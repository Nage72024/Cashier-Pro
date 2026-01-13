import { getPrismaClient } from '@/config/prisma';
import { AppError } from '@/common/app-error';
import type { Prisma } from '@prisma/client';
import { PrismaSupplierRepository } from '@/infrastructure/database';
import { PrismaStockLevelRepository } from '@/infrastructure/database';

const prisma = getPrismaClient();
const supplierRepository = new PrismaSupplierRepository(prisma);
const stockRepository = new PrismaStockLevelRepository(prisma);

type PurchaseItemInput = {
  productId: string;
  variantId?: string | null;
  quantity: number;
  cost: number;
  landedCost?: number;
  metadata?: Record<string, unknown>;
};

export type CreatePurchasePayload = {
  supplierId: string;
  invoiceNumber?: string | null;
  status?: string;
  items: PurchaseItemInput[];
  notes?: string | null;
  payments?: Array<{
    amount: number;
    method: string;
    reference?: string | null;
  }>;
};

export type PurchasePaymentPayload = {
  purchaseId: string;
  amount: number;
  method: string;
  reference?: string | null;
};

const generatePurchaseNumber = (): string => `PO-${Date.now()}`;

const sumItems = (items: PurchaseItemInput[]) =>
  items.reduce(
    (acc, item) => {
      const lineTotal = item.cost * item.quantity + (item.landedCost ?? 0);
      acc.subtotal += item.cost * item.quantity;
      acc.total += lineTotal;
      return acc;
    },
    { subtotal: 0, total: 0 },
  );

const updateAverageCost = async (
  tx: Prisma.TransactionClient,
  productId: string,
  incomingQuantity: number,
  incomingCost: number,
) => {
  const product = await tx.product.findUnique({
    where: { id: productId },
    select: { cost_price: true },
  });

  const currentStock = await tx.stockLevel.aggregate({
    _sum: { quantity: true },
    where: { product_id: productId },
  });

  const existingQty = currentStock._sum.quantity ?? 0;
  const existingCost = Number(product?.cost_price ?? 0);
  const totalQty = existingQty + incomingQuantity;

  const nextCost =
    totalQty > 0
      ? (existingQty * existingCost + incomingQuantity * incomingCost) / totalQty
      : incomingCost;

  await tx.product.update({
    where: { id: productId },
    data: { cost_price: nextCost },
  });
};

export type PurchaseListFilter = {
  supplierId?: string | null;
  status?: string | null;
  from?: string | null;
  to?: string | null;
};

const calculatePaymentStatus = (totalPaid: number, total: number): 'PAID' | 'PARTIAL' | 'UNPAID' => {
  if (totalPaid >= total) {
    return 'PAID';
  } else if (totalPaid > 0) {
    return 'PARTIAL';
  } else {
    return 'UNPAID';
  }
};

export class PurchasesService {
  async listPurchases(filter?: PurchaseListFilter) {
    const where: Prisma.PurchaseInvoiceWhereInput = {};

    if (filter?.supplierId) {
      where.supplier_id = filter.supplierId;
    }

    if (filter?.status) {
      where.status = filter.status;
    }

    if (filter?.from || filter?.to) {
      where.created_at = {};
      if (filter.from) {
        where.created_at.gte = new Date(filter.from);
      }
      if (filter.to) {
        where.created_at.lte = new Date(filter.to);
      }
    }

    const purchases = await prisma.purchaseInvoice.findMany({
      where: Object.keys(where).length > 0 ? where : {},
      include: {
        supplier: { select: { id: true, name: true } },
        payments: { select: { amount: true } },
      },
      orderBy: { created_at: 'desc' },
      take: 100,
    });

    return purchases.map((purchase) => {
      const total = Number(purchase.total);
      const totalPaid = purchase.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
      const paymentStatus = calculatePaymentStatus(totalPaid, total);

      return {
        id: purchase.id,
        invoiceNumber: purchase.invoice_number,
        supplier: purchase.supplier
          ? { id: purchase.supplier.id, name: purchase.supplier.name }
          : { id: '', name: 'N/A' },
        total,
        totalPaid,
        paymentStatus,
        status: purchase.status,
        createdAt: purchase.created_at,
      };
    });
  }

  async getPurchase(purchaseId: string) {
    const purchase = await prisma.purchaseInvoice.findUnique({
      where: { id: purchaseId },
      include: {
        supplier: true,
        items: true,
        payments: true,
      },
    });

    if (!purchase) {
      throw new AppError('Purchase invoice not found', { code: 'PURCHASE_NOT_FOUND', statusCode: 404 });
    }

    const total = Number(purchase.total);
    const totalPaid = purchase.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    const remaining = total - totalPaid;
    const paymentStatus = calculatePaymentStatus(totalPaid, total);

    return {
      id: purchase.id,
      invoiceNumber: purchase.invoice_number,
      supplier: purchase.supplier,
      status: purchase.status,
      subtotal: Number(purchase.subtotal),
      tax: Number(purchase.tax),
      total,
      totalPaid,
      remaining,
      paymentStatus,
      items: purchase.items.map((item) => ({
        id: item.id,
        productId: item.product_id,
        variantId: item.variant_id,
        quantity: item.quantity,
        cost: Number(item.cost),
        landedCost: Number(item.landed_cost ?? 0),
      })),
      payments: purchase.payments.map((payment) => ({
        id: payment.id,
        amount: Number(payment.amount),
        method: payment.method,
        reference: payment.reference,
        createdAt: payment.created_at,
      })),
      createdAt: purchase.created_at,
    };
  }

  async createPurchase(payload: CreatePurchasePayload) {
    if (!payload.items.length) {
      throw new AppError('Purchase must include at least one item', {
        code: 'PURCHASE_EMPTY',
        statusCode: 422,
      });
    }

    const totals = sumItems(payload.items);
    const invoiceNumber = payload.invoiceNumber ?? generatePurchaseNumber();

    const purchase = await prisma.$transaction(async (tx) => {
      const createdInvoice = await tx.purchaseInvoice.create({
        data: {
          supplier_id: payload.supplierId,
          invoice_number: invoiceNumber,
          status: payload.status ?? 'RECEIVED',
          subtotal: totals.subtotal,
          total: totals.total,
          tax: totals.total - totals.subtotal,
        },
      });

      await Promise.all(
        payload.items.map(async (item) => {
          await tx.purchaseItem.create({
            data: {
              purchase_id: createdInvoice.id,
              product_id: item.productId,
              variant_id: item.variantId ?? null,
              quantity: item.quantity,
              cost: item.cost,
              landed_cost: item.landedCost ?? 0,
              metadata: item.metadata ? JSON.stringify(item.metadata) : null,
            },
          });

          // Update stock using stock repository
          await stockRepository.adjust(
            item.productId,
            item.variantId ?? null,
            item.quantity,
            'Purchase',
            createdInvoice.id,
          );

          await tx.stockMovement.create({
            data: {
              product_id: item.productId,
              variant_id: item.variantId ?? null,
              quantity: item.quantity,
              type: 'Purchase',
              ref_id: createdInvoice.id,
            },
          });

          await updateAverageCost(tx, item.productId, item.quantity, item.cost);
        }),
      );

      // Add supplier ledger entry
      await supplierRepository.appendLedgerEntry({
        supplierId: payload.supplierId,
        description: `Purchase ${invoiceNumber}`,
        referenceId: createdInvoice.id,
        referenceType: 'PURCHASE',
        debit: totals.total,
      });

      if (payload.payments?.length) {
        await Promise.all(
          payload.payments.map((payment) =>
            tx.purchasePayment.create({
              data: {
                purchase_id: createdInvoice.id,
                amount: payment.amount,
                method: payment.method,
                reference: payment.reference ?? null,
              },
            }),
          ),
        );

        const paymentTotal = payload.payments.reduce((sum, p) => sum + p.amount, 0);
        if (paymentTotal > 0) {
          await supplierRepository.appendLedgerEntry({
            supplierId: payload.supplierId,
            description: `Payment for ${invoiceNumber}`,
            referenceId: createdInvoice.id,
            referenceType: 'PURCHASE_PAYMENT',
            credit: paymentTotal,
          });
        }
      }

      return createdInvoice;
    });

    return this.getPurchase(purchase.id);
  }

  async recordPayment(payload: PurchasePaymentPayload) {
    const purchase = await prisma.purchaseInvoice.findUnique({
      where: { id: payload.purchaseId },
    });

    if (!purchase) {
      throw new AppError('Purchase invoice not found', { code: 'PURCHASE_NOT_FOUND', statusCode: 404 });
    }

    if (payload.amount <= 0) {
      throw new AppError('Payment amount must be greater than zero', {
        code: 'PAYMENT_INVALID',
        statusCode: 422,
      });
    }

    const payment = await prisma.purchasePayment.create({
      data: {
        purchase_id: purchase.id,
        amount: payload.amount,
        method: payload.method,
        reference: payload.reference ?? null,
      },
    });

    await supplierRepository.appendLedgerEntry({
      supplierId: purchase.supplier_id,
      description: `Payment towards ${purchase.invoice_number}`,
      referenceId: payment.id,
      referenceType: 'PURCHASE_PAYMENT',
      credit: payload.amount,
    });

    return this.getPurchase(purchase.id);
  }
}

export const purchasesService = new PurchasesService();

