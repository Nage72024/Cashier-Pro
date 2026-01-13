import { PrismaClient } from '@prisma/client';
import { ISupplierRepository } from '@/core/interfaces/supplier-repository.interface';
import { SupplierEntity, SupplierLedgerEntry, SupplierPaymentEntity } from '@/core/entities/supplier.entity';
import { PaginationParams, PaginatedResult, Decimal } from '@/core/types/common.types';

export interface SupplierWithStats extends SupplierEntity {
  balance: number;
  openingBalance: number;
  totalPurchases: number;
  totalPayments: number;
  lastPurchase?: {
    id: string;
    invoiceNumber: string;
    total: number;
    status: string;
    createdAt: Date;
  } | null;
}

export class PrismaSupplierRepository implements ISupplierRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string): Promise<SupplierEntity | null> {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id, deleted_at: null },
    });
    return supplier as any as SupplierEntity | null;
  }

  async findAll(params?: PaginationParams): Promise<PaginatedResult<SupplierEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [suppliers, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where: { deleted_at: null },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.supplier.count({ where: { deleted_at: null } }),
    ]);

    return {
      data: suppliers as any as SupplierEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: Partial<SupplierEntity>): Promise<SupplierEntity> {
    const supplier = await this.prisma.supplier.create({
      data: data as any,
    });
    return supplier as SupplierEntity;
  }

  async update(id: string, data: Partial<SupplierEntity>): Promise<SupplierEntity> {
    const supplier = await this.prisma.supplier.update({
      where: { id },
      data: data as any,
    });
    return supplier as SupplierEntity;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.supplier.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.supplier.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async findByPhone(phone: string): Promise<SupplierEntity | null> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { phone, deleted_at: null },
    });
    return supplier as any as SupplierEntity | null;
  }

  async findByEmail(email: string): Promise<SupplierEntity | null> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { email, deleted_at: null },
    });
    return supplier as any as SupplierEntity | null;
  }

  async search(term: string, params?: PaginationParams): Promise<PaginatedResult<SupplierEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [suppliers, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where: {
          deleted_at: null,
          OR: [
            { name: { contains: term } },
            { phone: { contains: term } },
            { email: { contains: term } },
          ],
        },
        skip,
        take: limit,
      }),
      this.prisma.supplier.count({
        where: {
          deleted_at: null,
          OR: [
            { name: { contains: term } },
            { phone: { contains: term } },
            { email: { contains: term } },
          ],
        },
      }),
    ]);

    return {
      data: suppliers as any as SupplierEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ============================================
  // LEDGER METHODS
  // ============================================

  private async calculateNextBalance(supplierId: string): Promise<number> {
    const lastEntry = await this.prisma.supplierLedgerEntry.findFirst({
      where: { supplier_id: supplierId },
      orderBy: { created_at: 'desc' },
      select: { balance: true },
    });

    return lastEntry ? Number(lastEntry.balance) : 0;
  }

  async appendLedgerEntry(params: {
    supplierId: string;
    description: string;
    referenceId?: string | null;
    referenceType?: string | null;
    debit?: number;
    credit?: number;
  }): Promise<SupplierLedgerEntry> {
    const currentBalance = await this.calculateNextBalance(params.supplierId);
    const debit = params.debit ?? 0;
    const credit = params.credit ?? 0;
    const nextBalance = currentBalance + debit - credit;

    const entry = await this.prisma.supplierLedgerEntry.create({
      data: {
        supplier_id: params.supplierId,
        description: params.description,
        reference_id: params.referenceId ?? null,
        reference_type: params.referenceType ?? null,
        debit,
        credit,
        balance: nextBalance,
      },
    });

    return {
      id: entry.id,
      supplier_id: entry.supplier_id,
      reference_id: entry.reference_id,
      reference_type: entry.reference_type,
      description: entry.description,
      debit: Number(entry.debit),
      credit: Number(entry.credit),
      balance: Number(entry.balance),
      created_at: entry.created_at,
    } as SupplierLedgerEntry;
  }

  async getLedgerEntries(
    supplierId: string,
    params?: { limit?: number; from?: Date | null; to?: Date | null }
  ): Promise<SupplierLedgerEntry[]> {
    const entries = await this.prisma.supplierLedgerEntry.findMany({
      where: {
        supplier_id: supplierId,
        ...(params?.from && { created_at: { gte: params.from } }),
        ...(params?.to && { created_at: { lte: params.to } }),
      },
      orderBy: { created_at: 'desc' },
      take: params?.limit ?? 100,
    });

    return entries.map((entry) => ({
      id: entry.id,
      supplier_id: entry.supplier_id,
      reference_id: entry.reference_id,
      reference_type: entry.reference_type,
      description: entry.description,
      debit: Number(entry.debit),
      credit: Number(entry.credit),
      balance: Number(entry.balance),
      created_at: entry.created_at,
    })) as SupplierLedgerEntry[];
  }

  // ============================================
  // PAYMENT METHODS
  // ============================================

  async recordPayment(params: {
    supplierId: string;
    amount: number;
    method: string;
    reference?: string | null;
    note?: string | null;
  }): Promise<SupplierPaymentEntity> {
    if (params.amount <= 0) {
      throw new Error('Payment amount must be greater than zero');
    }

    const payment = await this.prisma.supplierPayment.create({
      data: {
        supplier_id: params.supplierId,
        amount: params.amount,
        method: params.method,
        reference: params.reference ?? null,
      },
    });

    // Add ledger entry for payment
    await this.appendLedgerEntry({
      supplierId: params.supplierId,
      description: params.note ?? `Payment (${params.method})`,
      referenceId: payment.id,
      referenceType: 'PAYMENT',
      credit: params.amount,
    });

    return {
      id: payment.id,
      supplier_id: payment.supplier_id,
      amount: Number(payment.amount),
      method: payment.method,
      reference: payment.reference,
      created_at: payment.created_at,
    } as SupplierPaymentEntity;
  }

  async getSupplierPayments(supplierId: string, limit: number = 100): Promise<SupplierPaymentEntity[]> {
    const payments = await this.prisma.supplierPayment.findMany({
      where: {
        supplier_id: supplierId,
      },
      orderBy: { created_at: 'desc' },
      take: limit,
    });

    return payments.map((payment) => ({
      id: payment.id,
      supplier_id: payment.supplier_id,
      amount: Number(payment.amount),
      method: payment.method,
      reference: payment.reference,
      created_at: payment.created_at,
    })) as SupplierPaymentEntity[];
  }

  // ============================================
  // PURCHASE INVOICE METHODS
  // ============================================

  async getSupplierPurchases(supplierId: string, limit: number = 10) {
    const purchases = await this.prisma.purchaseInvoice.findMany({
      where: {
        supplier_id: supplierId,
      },
      orderBy: { created_at: 'desc' },
      take: limit,
      select: {
        id: true,
        invoice_number: true,
        total: true,
        status: true,
        created_at: true,
      },
    });

    return purchases.map((purchase) => ({
      id: purchase.id,
      invoiceNumber: purchase.invoice_number,
      total: Number(purchase.total),
      status: purchase.status,
      createdAt: purchase.created_at,
    }));
  }

  // ============================================
  // SUPPLIER WITH STATISTICS
  // ============================================

  async getSupplierWithStats(supplierId: string): Promise<SupplierWithStats | null> {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: supplierId, deleted_at: null },
      include: {
        ledgerEntries: {
          take: 1,
          orderBy: { created_at: 'desc' },
          select: { balance: true },
        },
        purchases: {
          select: { total: true },
        },
        payments: {
          select: { amount: true },
        },
      },
    });

    if (!supplier) {
      return null;
    }

    // Get opening balance from first ledger entry
    const firstLedgerEntry = await this.prisma.supplierLedgerEntry.findFirst({
      where: { supplier_id: supplierId },
      orderBy: { created_at: 'asc' },
      select: { balance: true, debit: true },
    });

    const balance = Number(supplier.ledgerEntries[0]?.balance ?? 0);
    const totalPurchases = supplier.purchases.reduce((sum, purchase) => sum + Number(purchase.total), 0);
    const totalPayments = supplier.payments.reduce((sum, pay) => sum + Number(pay.amount), 0);
    const openingBalance = firstLedgerEntry && Number(firstLedgerEntry.debit) > 0 
      ? Number(firstLedgerEntry.debit) 
      : 0;

    // Get last purchase
    const lastPurchase = await this.prisma.purchaseInvoice.findFirst({
      where: { supplier_id: supplierId },
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        invoice_number: true,
        total: true,
        status: true,
        created_at: true,
      },
    });

    return {
      id: supplier.id,
      name: supplier.name,
      contact_info: supplier.contact_info,
      email: supplier.email,
      phone: supplier.phone,
      tax_number: supplier.tax_number,
      address: supplier.address,
      created_at: supplier.created_at,
      updated_at: supplier.updated_at,
      deleted_at: supplier.deleted_at,
      balance,
      openingBalance,
      totalPurchases,
      totalPayments,
      lastPurchase: lastPurchase
        ? {
            id: lastPurchase.id,
            invoiceNumber: lastPurchase.invoice_number,
            total: Number(lastPurchase.total),
            status: lastPurchase.status,
            createdAt: lastPurchase.created_at,
          }
        : null,
    };
  }

  async listSuppliersWithStats(): Promise<SupplierWithStats[]> {
    const suppliers = await this.prisma.supplier.findMany({
      where: { deleted_at: null },
      orderBy: { created_at: 'desc' },
      include: {
        ledgerEntries: {
          take: 1,
          orderBy: { created_at: 'desc' },
          select: { balance: true },
        },
        purchases: {
          select: { total: true },
        },
        payments: {
          select: { amount: true },
        },
      },
    });

    // Get opening balances for all suppliers
    const supplierIds = suppliers.map((s) => s.id);
    const allFirstEntries = await this.prisma.supplierLedgerEntry.findMany({
      where: {
        supplier_id: { in: supplierIds },
      },
      orderBy: [{ supplier_id: 'asc' }, { created_at: 'asc' }],
      select: {
        supplier_id: true,
        debit: true,
      },
    });

    const openingBalanceMap = new Map<string, number>();
    for (const entry of allFirstEntries) {
      if (!openingBalanceMap.has(entry.supplier_id)) {
        openingBalanceMap.set(entry.supplier_id, Number(entry.debit) > 0 ? Number(entry.debit) : 0);
      }
    }

    // Get last purchases for all suppliers
    const lastPurchases = await this.prisma.purchaseInvoice.findMany({
      where: {
        supplier_id: { in: supplierIds },
      },
      orderBy: [{ supplier_id: 'asc' }, { created_at: 'desc' }],
      select: {
        supplier_id: true,
        id: true,
        invoice_number: true,
        total: true,
        status: true,
        created_at: true,
      },
    });

    const lastPurchaseMap = new Map<string, typeof lastPurchases[0]>();
    for (const purchase of lastPurchases) {
      if (!lastPurchaseMap.has(purchase.supplier_id)) {
        lastPurchaseMap.set(purchase.supplier_id, purchase);
      }
    }

    return suppliers.map((supplier) => {
      const balance = Number(supplier.ledgerEntries[0]?.balance ?? 0);
      const totalPurchases = supplier.purchases.reduce((sum, purchase) => sum + Number(purchase.total), 0);
      const totalPayments = supplier.payments.reduce((sum, pay) => sum + Number(pay.amount), 0);
      const openingBalance = openingBalanceMap.get(supplier.id) ?? 0;
      const lastPurchase = lastPurchaseMap.get(supplier.id);

      return {
        id: supplier.id,
        name: supplier.name,
        contact_info: supplier.contact_info,
        email: supplier.email,
        phone: supplier.phone,
        tax_number: supplier.tax_number,
        address: supplier.address,
        created_at: supplier.created_at,
        updated_at: supplier.updated_at,
        deleted_at: supplier.deleted_at,
        balance,
        openingBalance,
        totalPurchases,
        totalPayments,
        lastPurchase: lastPurchase
          ? {
              id: lastPurchase.id,
              invoiceNumber: lastPurchase.invoice_number,
              total: Number(lastPurchase.total),
              status: lastPurchase.status,
              createdAt: lastPurchase.created_at,
            }
          : null,
      };
    });
  }
}

