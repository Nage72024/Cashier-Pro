import { PrismaClient } from '@prisma/client';
import { IInvoiceRepository } from '@/core/interfaces/invoice-repository.interface';
import { InvoiceEntity } from '@/core/entities/invoice.entity';
import { PaginationParams, PaginatedResult, DateRange } from '@/core/types/common.types';

export class PrismaInvoiceRepository implements IInvoiceRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string): Promise<InvoiceEntity | null> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id, deleted_at: null },
      include: {
        items: true,
        payments: true,
        customer: true,
      },
    });
    return invoice as InvoiceEntity | null;
  }

  async findAll(params?: PaginationParams): Promise<PaginatedResult<InvoiceEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { deleted_at: null },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          customer: true,
          items: true,
        },
      }),
      this.prisma.invoice.count({ where: { deleted_at: null } }),
    ]);

    return {
      data: invoices as any as InvoiceEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: Partial<InvoiceEntity>): Promise<InvoiceEntity> {
    const invoice = await this.prisma.invoice.create({
      data: data as any,
    });
    return invoice as any as InvoiceEntity;
  }

  async update(id: string, data: Partial<InvoiceEntity>): Promise<InvoiceEntity> {
    const invoice = await this.prisma.invoice.update({
      where: { id },
      data: data as any,
    });
    return invoice as any as InvoiceEntity;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.invoice.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.invoice.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async findByInvoiceNumber(invoiceNumber: string): Promise<InvoiceEntity | null> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { invoice_number: invoiceNumber },
      include: {
        items: true,
        payments: true,
      },
    });
    return invoice as InvoiceEntity | null;
  }

  async findByCustomer(customerId: string, params?: PaginationParams): Promise<PaginatedResult<InvoiceEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { customer_id: customerId, deleted_at: null },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.invoice.count({ where: { customer_id: customerId, deleted_at: null } }),
    ]);

    return {
      data: invoices as any as InvoiceEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByShift(shiftId: string, params?: PaginationParams): Promise<PaginatedResult<InvoiceEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { shift_id: shiftId, deleted_at: null },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.invoice.count({ where: { shift_id: shiftId, deleted_at: null } }),
    ]);

    return {
      data: invoices as any as InvoiceEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByDateRange(range: DateRange, params?: PaginationParams): Promise<PaginatedResult<InvoiceEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where: {
          created_at: {
            gte: range.from,
            lte: range.to,
          },
          deleted_at: null,
        },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.invoice.count({
        where: {
          created_at: {
            gte: range.from,
            lte: range.to,
          },
          deleted_at: null,
        },
      }),
    ]);

    return {
      data: invoices as any as InvoiceEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getNextInvoiceNumber(): Promise<string> {
    const sequence = await this.prisma.documentSequence.findUnique({
      where: { key: 'invoice' },
    });

    if (!sequence) {
      throw new Error('Invoice sequence not found');
    }

    const nextNumber = sequence.current + 1;
    await this.prisma.documentSequence.update({
      where: { key: 'invoice' },
      data: { current: nextNumber },
    });

    const paddedNumber = String(nextNumber).padStart(sequence.padding, '0');
    return `${sequence.prefix || ''}${paddedNumber}`;
  }
}


