import { PrismaClient } from '@prisma/client';
import { ICustomerRepository } from '@/core/interfaces/customer-repository.interface';
import { CustomerEntity, CustomerLedgerEntry, CustomerPaymentEntity } from '@/core/entities/customer.entity';
import { PaginationParams, PaginatedResult, Decimal } from '@/core/types/common.types';

type AccountStatus = 'GOOD' | 'OVERDUE' | 'LIMIT_EXCEEDED';

export interface CustomerWithStats extends CustomerEntity {
  balance: number;
  totalPurchases: number;
  totalPayments: number;
  accountStatus: AccountStatus;
}

export class PrismaCustomerRepository implements ICustomerRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string): Promise<CustomerEntity | null> {
    const customer = await this.prisma.customer.findUnique({
      where: { id, deleted_at: null },
    });
    return customer as any as CustomerEntity | null;
  }

  async findAll(params?: PaginationParams): Promise<PaginatedResult<CustomerEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        where: { deleted_at: null },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.customer.count({ where: { deleted_at: null } }),
    ]);

    return {
      data: customers as any as CustomerEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: Partial<CustomerEntity>): Promise<CustomerEntity> {
    const customer = await this.prisma.customer.create({
      data: data as any,
    });
    return customer as CustomerEntity;
  }

  async update(id: string, data: Partial<CustomerEntity>): Promise<CustomerEntity> {
    const customer = await this.prisma.customer.update({
      where: { id },
      data: data as any,
    });
    return customer as CustomerEntity;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.customer.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.customer.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async findByPhone(phone: string): Promise<CustomerEntity | null> {
    const customer = await this.prisma.customer.findFirst({
      where: { phone, deleted_at: null },
    });
    return customer as any as CustomerEntity | null;
  }

  async findByEmail(email: string): Promise<CustomerEntity | null> {
    const customer = await this.prisma.customer.findFirst({
      where: { email, deleted_at: null },
    });
    return customer as any as CustomerEntity | null;
  }

  async search(term: string, params?: PaginationParams): Promise<PaginatedResult<CustomerEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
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
      this.prisma.customer.count({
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
      data: customers as any as CustomerEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateBalance(customerId: string, amount: Decimal): Promise<CustomerEntity> {
    const customer = await this.prisma.customer.update({
      where: { id: customerId },
      data: { opening_balance: amount },
    });
    return customer as CustomerEntity;
  }

  async updateLoyaltyPoints(customerId: string, points: Decimal): Promise<CustomerEntity> {
    const customer = await this.prisma.customer.update({
      where: { id: customerId },
      data: { loyalty_points: points },
    });
    return customer as CustomerEntity;
  }

  // ============================================
  // LEDGER METHODS
  // ============================================

  private async calculateNextBalance(customerId: string): Promise<number> {
    const lastEntry = await this.prisma.customerLedgerEntry.findFirst({
      where: { customer_id: customerId },
      orderBy: { created_at: 'desc' },
      select: { balance: true },
    });

    return lastEntry ? Number(lastEntry.balance) : 0;
  }

  async appendLedgerEntry(params: {
    customerId: string;
    description: string;
    referenceId?: string | null;
    referenceType?: string | null;
    debit?: number;
    credit?: number;
  }): Promise<CustomerLedgerEntry> {
    const currentBalance = await this.calculateNextBalance(params.customerId);
    const debit = params.debit ?? 0;
    const credit = params.credit ?? 0;
    const nextBalance = currentBalance + debit - credit;

    const entry = await this.prisma.customerLedgerEntry.create({
      data: {
        customer_id: params.customerId,
        description: params.description,
        reference_id: params.referenceId ?? null,
        reference_type: params.referenceType ?? null,
        debit,
        credit,
        balance: nextBalance,
      },
    });

    return entry as any as CustomerLedgerEntry;
  }

  async getLedgerEntries(
    customerId: string,
    params?: { limit?: number; from?: Date | null; to?: Date | null }
  ): Promise<CustomerLedgerEntry[]> {
    const entries = await this.prisma.customerLedgerEntry.findMany({
      where: {
        customer_id: customerId,
        ...(params?.from && { created_at: { gte: params.from } }),
        ...(params?.to && { created_at: { lte: params.to } }),
      },
      orderBy: { created_at: 'desc' },
      take: params?.limit ?? 100,
    });

    return entries.map((entry) => ({
      id: entry.id,
      customer_id: entry.customer_id,
      reference_id: entry.reference_id,
      reference_type: entry.reference_type,
      description: entry.description,
      debit: Number(entry.debit),
      credit: Number(entry.credit),
      balance: Number(entry.balance),
      created_at: entry.created_at,
    })) as CustomerLedgerEntry[];
  }

  // ============================================
  // PAYMENT METHODS
  // ============================================

  async recordPayment(params: {
    customerId: string;
    amount: number;
    method: string;
    reference?: string | null;
    note?: string | null;
  }): Promise<CustomerPaymentEntity> {
    if (params.amount <= 0) {
      throw new Error('Payment amount must be greater than zero');
    }

    const payment = await this.prisma.customerPayment.create({
      data: {
        customer_id: params.customerId,
        amount: params.amount,
        method: params.method,
        reference: params.reference ?? null,
      },
    });

    // Add ledger entry for payment
    await this.appendLedgerEntry({
      customerId: params.customerId,
      description: params.note ?? `Payment (${params.method})`,
      referenceId: payment.id,
      referenceType: 'PAYMENT',
      credit: params.amount,
    });

    return payment as any as CustomerPaymentEntity;
  }

  async getCustomerPayments(customerId: string, limit: number = 100): Promise<CustomerPaymentEntity[]> {
    const payments = await this.prisma.customerPayment.findMany({
      where: {
        customer_id: customerId,
      },
      orderBy: { created_at: 'desc' },
      take: limit,
    });

    return payments.map((payment) => ({
      id: payment.id,
      customer_id: payment.customer_id,
      amount: Number(payment.amount),
      method: payment.method,
      reference: payment.reference,
      created_at: payment.created_at,
    })) as CustomerPaymentEntity[];
  }

  // ============================================
  // INVOICE METHODS
  // ============================================

  async getCustomerInvoices(customerId: string, limit: number = 10) {
    const invoices = await this.prisma.invoice.findMany({
      where: {
        customer_id: customerId,
        deleted_at: null,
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

    return invoices.map((invoice) => ({
      id: invoice.id,
      invoiceNumber: invoice.invoice_number,
      total: Number(invoice.total),
      status: invoice.status,
      createdAt: invoice.created_at,
    }));
  }

  // ============================================
  // CUSTOMER WITH STATISTICS
  // ============================================

  async getCustomerWithStats(customerId: string): Promise<CustomerWithStats | null> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId, deleted_at: null },
      include: {
        ledgerEntries: {
          take: 1,
          orderBy: { created_at: 'desc' },
          select: { balance: true },
        },
        invoices: {
          where: { deleted_at: null },
          select: { total: true },
        },
        payments: {
          select: { amount: true },
        },
      },
    });

    if (!customer) {
      return null;
    }

    const balance = Number(customer.ledgerEntries[0]?.balance ?? customer.opening_balance ?? 0);
    const totalPurchases = customer.invoices.reduce((sum, inv) => sum + Number(inv.total), 0);
    const totalPayments = customer.payments.reduce((sum, pay) => sum + Number(pay.amount), 0);
    const creditLimit = Number(customer.credit_limit ?? 0);

    // Calculate account status
    let accountStatus: AccountStatus = 'GOOD';
    if (creditLimit > 0 && balance > creditLimit) {
      accountStatus = 'LIMIT_EXCEEDED';
    } else if (balance < 0) {
      accountStatus = 'OVERDUE';
    }

    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      opening_balance: Number(customer.opening_balance ?? 0),
      credit_limit: creditLimit,
      loyalty_points: Number(customer.loyalty_points ?? 0),
      created_at: customer.created_at,
      updated_at: customer.updated_at,
      deleted_at: customer.deleted_at,
      balance,
      totalPurchases,
      totalPayments,
      accountStatus,
    };
  }

  async listCustomersWithStats(): Promise<CustomerWithStats[]> {
    const customers = await this.prisma.customer.findMany({
      where: { deleted_at: null },
      orderBy: { created_at: 'desc' },
      include: {
        ledgerEntries: {
          take: 1,
          orderBy: { created_at: 'desc' },
          select: { balance: true },
        },
        invoices: {
          where: { deleted_at: null },
          select: { total: true },
        },
        payments: {
          select: { amount: true },
        },
      },
    });

    return customers.map((customer) => {
      const balance = Number(customer.ledgerEntries[0]?.balance ?? customer.opening_balance ?? 0);
      const totalPurchases = customer.invoices.reduce((sum, inv) => sum + Number(inv.total), 0);
      const totalPayments = customer.payments.reduce((sum, pay) => sum + Number(pay.amount), 0);
      const creditLimit = Number(customer.credit_limit ?? 0);

      // Calculate account status
      let accountStatus: AccountStatus = 'GOOD';
      if (creditLimit > 0 && balance > creditLimit) {
        accountStatus = 'LIMIT_EXCEEDED';
      } else if (balance < 0) {
        accountStatus = 'OVERDUE';
      }

      return {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        opening_balance: Number(customer.opening_balance ?? 0),
        credit_limit: creditLimit,
        loyalty_points: Number(customer.loyalty_points ?? 0),
        created_at: customer.created_at,
        updated_at: customer.updated_at,
        deleted_at: customer.deleted_at,
        balance,
        totalPurchases,
        totalPayments,
        accountStatus,
      };
    });
  }
}


