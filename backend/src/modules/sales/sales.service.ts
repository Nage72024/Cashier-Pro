import { Prisma } from '@prisma/client';
import { getPrismaClient } from '@/config/prisma';
import { AppError } from '@/common/app-error';
import { assertPermission } from '@/common/permission';
import { strategyFactory, type CartItem } from './strategies';
import { getNextSequence } from '@/common/document-sequence';

const prisma = getPrismaClient();

type PaymentInput = {
  method: string;
  amount: number;
  reference?: string | null;
  metadata?: Record<string, unknown>;
};

export type CreateInvoicePayload = {
  storeMode: string;
  type: string;
  customerId?: string | null;
  shiftId?: string | null;
  actorId?: string | null;
  items: CartItem[];
  payments: PaymentInput[];
  generalDiscount?: number; // خصم عام على الفاتورة (مبلغ ثابت)
};

export type HoldOrderPayload = {
  reference?: string;
  shiftId?: string | null;
  customerId?: string | null;
  actorId: string;
  items: CartItem[];
  payments: PaymentInput[];
  note?: string | null;
  generalDiscount?: number;
};

export type ResumeHeldOrderPayload = {
  holdId?: string;
  reference?: string;
};

export type DeleteHeldOrderPayload = {
  holdId?: string;
  reference?: string;
  actorId: string;
};

type RefundItemInput = {
  invoiceItemId: string;
  quantity: number;
  amount: number;
};

export type RefundPayload = {
  invoiceId: string;
  shiftId?: string | null;
  actorId: string;
  reason?: string | null;
  items: RefundItemInput[];
  payments: PaymentInput[];
};

const CASH_METHODS = new Set(['cash', 'cash drawer']);

const generateHoldReference = (): string => `HOLD-${Date.now()}`;

const calculateTotals = async (
  items: CartItem[],
  vatRate: number,
  generalDiscount: number = 0,
) => {
  const result = items.reduce(
    (acc, item) => {
      const modifiersTotal =
        item.modifiers?.reduce((sum, modifier) => sum + modifier.additionalPrice, 0) ?? 0;
      const itemDiscount = item.discount ?? 0;
      const lineTotal = (item.price + modifiersTotal) * item.quantity - itemDiscount;
      return {
        subtotal: acc.subtotal + lineTotal,
        tax: acc.tax + lineTotal * vatRate,
        itemsDiscount: acc.itemsDiscount + itemDiscount,
      };
    },
    { subtotal: 0, tax: 0, itemsDiscount: 0 },
  );

  // تطبيق الخصم العام على المجموع الفرعي بعد خصومات المنتجات
  const subtotalAfterItemDiscounts = result.subtotal;
  const subtotalAfterGeneralDiscount = Math.max(0, subtotalAfterItemDiscounts - generalDiscount);
  
  // إعادة حساب الضريبة على المبلغ بعد الخصم العام
  const tax = subtotalAfterGeneralDiscount * vatRate;
  const total = subtotalAfterGeneralDiscount + tax;

  return {
    subtotal: subtotalAfterItemDiscounts,
    tax,
    total,
    itemsDiscount: result.itemsDiscount,
    generalDiscount,
  };
};

const isCashMethod = (method: string): boolean => CASH_METHODS.has(method.toLowerCase());

export class SalesService {
  private async ensureShiftIsOpen(shiftId?: string | null) {
    if (!shiftId) {
      return null;
    }

    const shift = await prisma.shiftSession.findUnique({ where: { id: shiftId } });
    if (!shift || shift.status !== 'OPEN') {
      throw new AppError('Selected shift is not available', { code: 'SHIFT_CLOSED', statusCode: 409 });
    }

    return shift;
  }

  private async adjustShiftExpectedCash(
    tx: Prisma.TransactionClient,
    shiftId: string | null | undefined,
    payments: PaymentInput[],
    direction: 1 | -1,
  ) {
    if (!shiftId) {
      return;
    }

    const cashDelta = payments
      .filter((payment) => isCashMethod(payment.method))
      .reduce((sum, payment) => sum + payment.amount, 0);

    if (!cashDelta) {
      return;
    }

    const amount = cashDelta * direction;
    await tx.shiftSession.update({
      where: { id: shiftId },
      data: {
        expected_cash: amount > 0 ? { increment: amount } : { decrement: Math.abs(amount) },
      },
    });
  }

  async createInvoice(payload: CreateInvoicePayload) {
    if (!payload.items.length) {
      throw new AppError('Invoice must contain at least one item', {
        code: 'EMPTY_INVOICE',
        statusCode: 422,
      });
    }

    if (payload.items.some((item) => item.allowPriceOverride)) {
      if (!payload.actorId) {
        throw new AppError('User context required for price override', {
          code: 'PERMISSION_REQUIRED',
          statusCode: 400,
        });
      }

      await assertPermission(payload.actorId, 'sales.price_override');
    }

    const strategy = strategyFactory(payload.storeMode as any);
    await strategy.validate(payload.items);
    await this.ensureShiftIsOpen(payload.shiftId ?? null);

    // Get VAT rate from settings
    const storeSettings = await prisma.storeSettings.findFirst();
    const vatRate = storeSettings ? Number(storeSettings.vat_rate) : 0.15;

    return prisma.$transaction(async (tx) => {
      // Get next invoice number from sequence
      const invoiceNumber = await getNextSequence(tx, 'invoice', 'INV');
      const generalDiscount = payload.generalDiscount ?? 0;
      const totals = await calculateTotals(payload.items, vatRate, generalDiscount);
      const invoice = await tx.invoice.create({
        data: {
          invoice_number: invoiceNumber,
          type: payload.type,
          customer_id: payload.customerId ?? null,
          shift_id: payload.shiftId ?? null,
          status: 'Paid',
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
          general_discount: generalDiscount,
          store_mode: payload.storeMode,
        },
      });

      await Promise.all(
        payload.items.map(async (item) => {
          // Get product cost for snapshot
          const product = await tx.product.findUnique({
            where: { id: item.productId },
            select: { cost_price: true },
          });

          const productCost = product ? Number(product.cost_price) : 0;

          await tx.invoiceItem.create({
            data: {
              invoice_id: invoice.id,
              product_id: item.productId,
              variant_id: item.variantId ?? null,
              serial_id: item.serialId ?? null,
              quantity: item.quantity,
              price: item.price,
              cost: productCost,
              discount: item.discount ?? 0,
              modifiers_json: item.modifiers ? JSON.stringify(item.modifiers) : null,
            },
          });

          const variantId = item.variantId ?? null;
          const existingStockLevel = await tx.stockLevel.findFirst({
            where: {
              product_id: item.productId,
              variant_id: variantId,
            },
          });

          const stockLevel = existingStockLevel
            ? await tx.stockLevel.update({
                where: { id: existingStockLevel.id },
                data: {
                  quantity: { decrement: item.quantity },
                },
              })
            : await tx.stockLevel.create({
                data: {
                  product_id: item.productId,
                  variant_id: variantId,
                  quantity: -item.quantity,
                  min_reorder_level: 0,
                },
              });

          if (stockLevel.quantity < 0) {
            throw new AppError('Insufficient stock during checkout', {
              code: 'OUT_OF_STOCK',
              statusCode: 409,
            });
          }

          await tx.stockMovement.create({
            data: {
              product_id: item.productId,
              variant_id: item.variantId ?? null,
              quantity: -item.quantity,
              type: 'Sale',
              ref_id: invoice.id,
            },
          });
        }),
      );

      await Promise.all(
        payload.payments.map((payment) =>
          tx.payment.create({
            data: {
              invoice_id: invoice.id,
              shift_id: payload.shiftId ?? null,
              method: payment.method,
              amount: payment.amount,
              reference: payment.reference ?? null,
              metadata: payment.metadata ? JSON.stringify(payment.metadata) : null,
            },
          }),
        ),
      );

      await this.adjustShiftExpectedCash(tx, payload.shiftId ?? null, payload.payments, 1);

      // Add loyalty points if customer exists
      if (payload.customerId) {
        const finalTotal = totals.total;
        const pointsEarned = Math.floor(finalTotal * 0.01); // 1 point per 100 EGP
        
        if (pointsEarned > 0) {
          await tx.customer.update({
            where: { id: payload.customerId },
            data: {
              loyalty_points: { increment: pointsEarned },
            },
          });

          await tx.invoice.update({
            where: { id: invoice.id },
            data: {
              points_earned: pointsEarned,
            },
          });
        }
      }

      return {
        invoiceId: invoice.id,
        invoiceNumber,
        total: totals.total,
      };
    });
  }

  async holdOrder(payload: HoldOrderPayload) {
    if (!payload.items.length) {
      throw new AppError('Cannot create an empty hold order', {
        code: 'EMPTY_HOLD',
        statusCode: 422,
      });
    }

    if (!payload.actorId) {
      throw new AppError('Actor ID is required', {
        code: 'MISSING_ACTOR_ID',
        statusCode: 400,
      });
    }

    await this.ensureShiftIsOpen(payload.shiftId ?? null);
    const reference = payload.reference ?? generateHoldReference();
    
    // Get VAT rate from settings
    const storeSettings = await prisma.storeSettings.findFirst();
    const vatRate = storeSettings ? Number(storeSettings.vat_rate) : 0.15;
    const generalDiscount = payload.generalDiscount ?? 0;
    const totals = await calculateTotals(payload.items, vatRate, generalDiscount);

    const heldOrder = await prisma.heldOrder.create({
      data: {
        reference,
        status: 'ACTIVE',
        total: totals.total,
        payload_json: JSON.stringify(payload),
        shift_id: payload.shiftId ?? null,
        customer_id: payload.customerId ?? null,
        created_by: payload.actorId,
        updated_by: payload.actorId,
      },
    });

    return { 
      id: heldOrder.id, 
      reference: heldOrder.reference, 
      total: Number(heldOrder.total) 
    };
  }

  async listHeldOrders() {
    const orders = await prisma.heldOrder.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { created_at: 'asc' },
      select: {
        id: true,
        reference: true,
        total: true,
        created_at: true,
        customer: { select: { name: true } },
      },
    });

    return orders.map((order) => ({
      id: order.id,
      reference: order.reference,
      total: Number(order.total),
      customerName: order.customer?.name ?? 'Walk-in',
      createdAt: order.created_at,
    }));
  }

  async resumeHeldOrder(payload: ResumeHeldOrderPayload) {
    if (!payload.holdId && !payload.reference) {
      throw new AppError('Either holdId or reference is required', {
        code: 'MISSING_IDENTIFIER',
        statusCode: 400,
      });
    }

    const heldOrder = payload.holdId
      ? await prisma.heldOrder.findUnique({ where: { id: payload.holdId } })
      : await prisma.heldOrder.findUnique({ where: { reference: payload.reference! } });

    if (!heldOrder) {
      throw new AppError('Hold order not found', { code: 'HOLD_NOT_FOUND', statusCode: 404 });
    }

    if (heldOrder.status !== 'ACTIVE') {
      throw new AppError('Hold order already processed', {
        code: 'HOLD_COMPLETED',
        statusCode: 409,
      });
    }

    return JSON.parse(heldOrder.payload_json) as HoldOrderPayload;
  }

  async deleteHeldOrder(payload: DeleteHeldOrderPayload) {
    if (!payload.holdId && !payload.reference) {
      throw new AppError('Either holdId or reference is required', {
        code: 'MISSING_IDENTIFIER',
        statusCode: 400,
      });
    }

    const heldOrder = payload.holdId
      ? await prisma.heldOrder.findUnique({ where: { id: payload.holdId } })
      : await prisma.heldOrder.findUnique({ where: { reference: payload.reference! } });

    if (!heldOrder) {
      throw new AppError('Hold order not found', { code: 'HOLD_NOT_FOUND', statusCode: 404 });
    }

    await prisma.heldOrder.update({
      where: { id: heldOrder.id },
      data: { status: 'CANCELLED', updated_by: payload.actorId },
    });

    return { success: true };
  }

  async createRefund(payload: RefundPayload) {
    if (!payload.items.length) {
      throw new AppError('Refund must include at least one item', {
        code: 'REFUND_EMPTY',
        statusCode: 422,
      });
    }

    await assertPermission(payload.actorId, 'sales.refund');
    await this.ensureShiftIsOpen(payload.shiftId ?? null);

    const invoice = await prisma.invoice.findUnique({
      where: { id: payload.invoiceId },
      include: { items: true },
    });

    if (!invoice) {
      throw new AppError('Original invoice not found', { code: 'INVOICE_NOT_FOUND', statusCode: 404 });
    }

    const itemsMap = new Map(
      invoice.items.map((item) => [item.id, { quantity: item.quantity, productId: item.product_id, variantId: item.variant_id }]),
    );

    payload.items.forEach((item) => {
      const source = itemsMap.get(item.invoiceItemId);
      if (!source) {
        throw new AppError('Invoice item not found', { code: 'REFUND_ITEM_INVALID', statusCode: 400 });
      }

      if (item.quantity > source.quantity) {
        throw new AppError('Refund quantity exceeds sold quantity', {
          code: 'REFUND_QTY_INVALID',
          statusCode: 422,
        });
      }
    });

    const refundTotal = payload.items.reduce((sum, item) => sum + item.amount, 0);
    const paymentsTotal = payload.payments.reduce((sum, payment) => sum + payment.amount, 0);

    if (Math.abs(refundTotal - paymentsTotal) > 0.01) {
      throw new AppError('Refund payments mismatch refunded amount', {
        code: 'REFUND_TOTAL_MISMATCH',
        statusCode: 422,
      });
    }

    return prisma.$transaction(async (tx) => {
      const refund = await tx.refundInvoice.create({
        data: {
          invoice_id: invoice.id,
          status: 'COMPLETED',
          reason: payload.reason ?? null,
          total_refund: refundTotal,
          created_by: payload.actorId,
          shift_id: payload.shiftId ?? null,
        },
      });

      await Promise.all(
        payload.items.map(async (item) => {
          const invoiceItem = itemsMap.get(item.invoiceItemId);
          if (!invoiceItem) {
            return;
          }

          const existingStockLevel = await tx.stockLevel.findFirst({
            where: {
              product_id: invoiceItem.productId,
              variant_id: invoiceItem.variantId,
            },
          });

          if (existingStockLevel) {
            await tx.stockLevel.update({
              where: { id: existingStockLevel.id },
              data: {
                quantity: { increment: item.quantity },
              },
            });
          } else {
            await tx.stockLevel.create({
              data: {
                product_id: invoiceItem.productId,
                variant_id: invoiceItem.variantId,
                quantity: item.quantity,
                min_reorder_level: 0,
              },
            });
          }

          await tx.stockMovement.create({
            data: {
              product_id: invoiceItem.productId,
              variant_id: invoiceItem.variantId,
              quantity: item.quantity,
              type: 'Return',
              ref_id: refund.id,
            },
          });
        }),
      );

      await this.adjustShiftExpectedCash(tx, payload.shiftId ?? null, payload.payments, -1);

      return { refundId: refund.id, total: refundTotal };
    });
  }

  async listInvoices(params?: {
    customerId?: string | null;
    shiftId?: string | null;
    from?: string | null;
    to?: string | null;
    limit?: number;
    page?: number;
  }) {
    const limit = params?.limit ?? 50;
    const page = params?.page ?? 1;
    const skip = (page - 1) * limit;

    const where: Prisma.InvoiceWhereInput = {
      deleted_at: null,
      ...(params?.customerId && { customer_id: params.customerId }),
      ...(params?.shiftId && { shift_id: params.shiftId }),
      ...(params?.from &&
        params?.to && {
          created_at: {
            gte: new Date(params.from),
            lte: new Date(params.to),
          },
        }),
    };

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        orderBy: { created_at: 'desc' },
        take: limit,
        skip,
        select: {
          id: true,
          invoice_number: true,
          total: true,
          status: true,
          created_at: true,
          customer: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.invoice.count({ where }),
    ]);

    return {
      items: invoices.map((invoice) => ({
        id: invoice.id,
        invoiceNumber: invoice.invoice_number,
        total: Number(invoice.total),
        status: invoice.status,
        createdAt: invoice.created_at,
        customer: invoice.customer
          ? {
              id: invoice.customer.id,
              name: invoice.customer.name,
            }
          : null,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getInvoice(invoiceId: string) {
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId, deleted_at: null },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            address: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                barcode: true,
              },
            },
          },
        },
        payments: true,
      },
    });

    if (!invoice) {
      throw new AppError('Invoice not found', { code: 'INVOICE_NOT_FOUND', statusCode: 404 });
    }

    return {
      id: invoice.id,
      invoiceNumber: invoice.invoice_number,
      type: invoice.type,
      status: invoice.status,
      storeMode: invoice.store_mode,
      subtotal: Number(invoice.subtotal),
      tax: Number(invoice.tax),
      total: Number(invoice.total),
      pointsEarned: Number(invoice.points_earned),
      pointsRedeemed: Number(invoice.points_redeemed),
      createdAt: invoice.created_at,
      updatedAt: invoice.updated_at,
      customer: invoice.customer
        ? {
            id: invoice.customer.id,
            name: invoice.customer.name,
            phone: invoice.customer.phone,
            email: invoice.customer.email,
            address: invoice.customer.address,
          }
        : null,
      items: invoice.items.map((item) => ({
        id: item.id,
        productId: item.product_id,
        product: {
          id: item.product.id,
          name: item.product.name,
          sku: item.product.sku,
          barcode: item.product.barcode,
        },
        variantId: item.variant_id,
        serialId: item.serial_id,
        quantity: item.quantity,
        price: Number(item.price),
        cost: Number(item.cost),
        modifiers: item.modifiers_json ? JSON.parse(item.modifiers_json) : null,
      })),
      payments: invoice.payments.map((payment) => ({
        id: payment.id,
        method: payment.method,
        amount: Number(payment.amount),
        reference: payment.reference,
        metadata: payment.metadata ? JSON.parse(payment.metadata) : null,
        createdAt: payment.created_at,
      })),
    };
  }

  async voidInvoice(payload: { invoiceId: string; actorId: string; reason?: string | null }) {
    await assertPermission(payload.actorId, 'sales.void_invoice');

    const invoice = await prisma.invoice.findUnique({
      where: { id: payload.invoiceId, deleted_at: null },
      include: {
        items: true,
        payments: true,
        customer: {
          select: {
            id: true,
            loyalty_points: true,
          },
        },
        shift: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    if (!invoice) {
      throw new AppError('Invoice not found', { code: 'INVOICE_NOT_FOUND', statusCode: 404 });
    }

    if (invoice.status === 'Void') {
      throw new AppError('Invoice is already voided', { code: 'INVOICE_ALREADY_VOIDED', statusCode: 400 });
    }

    return prisma.$transaction(async (tx) => {
      // Update invoice status to Void
      await tx.invoice.update({
        where: { id: payload.invoiceId },
        data: {
          status: 'Void',
        },
      });

      // Revert stock movements - increment stock levels
      await Promise.all(
        invoice.items.map(async (item) => {
          const variantId = item.variant_id ?? null;
          const existingStockLevel = await tx.stockLevel.findFirst({
            where: {
              product_id: item.product_id,
              variant_id: variantId,
            },
          });

          if (existingStockLevel) {
            await tx.stockLevel.update({
              where: { id: existingStockLevel.id },
              data: {
                quantity: { increment: item.quantity },
              },
            });
          } else {
            await tx.stockLevel.create({
              data: {
                product_id: item.product_id,
                variant_id: variantId,
                quantity: item.quantity,
                min_reorder_level: 0,
              },
            });
          }

          // Create reverse stock movement
          await tx.stockMovement.create({
            data: {
              product_id: item.product_id,
              variant_id: variantId,
              quantity: item.quantity,
              type: 'Return',
              ref_id: invoice.id,
            },
          });
        }),
      );

      // Revert payments - adjust shift expected cash
      if (invoice.shift && invoice.shift.status === 'OPEN') {
        const paymentInputs: PaymentInput[] = invoice.payments.map((payment) => ({
          method: payment.method,
          amount: Number(payment.amount),
          reference: payment.reference ?? null,
          ...(payment.metadata && { metadata: JSON.parse(payment.metadata) as Record<string, unknown> }),
        }));
        await this.adjustShiftExpectedCash(tx, invoice.shift.id, paymentInputs, -1);
      }

      // Revert loyalty points if customer exists and points were earned
      if (invoice.customer && Number(invoice.points_earned) > 0) {
        const pointsToRevert = Number(invoice.points_earned);
        if (pointsToRevert > 0) {
          const currentPoints = Number(invoice.customer.loyalty_points);
          const newPoints = Math.max(0, currentPoints - pointsToRevert);

          await tx.customer.update({
            where: { id: invoice.customer.id },
            data: {
              loyalty_points: newPoints,
            },
          });
        }
      }

      return { success: true, invoiceId: invoice.id };
    });
  }
}

export const salesService = new SalesService();

