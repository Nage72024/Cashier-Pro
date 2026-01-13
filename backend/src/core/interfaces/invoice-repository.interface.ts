import { IRepository } from './repository.interface';
import { InvoiceEntity, InvoiceItemEntity, PaymentEntity, HeldOrderEntity } from '../entities/invoice.entity';
import { PaginationParams, PaginatedResult, DateRange } from '../types/common.types';

export interface IInvoiceRepository extends IRepository<InvoiceEntity> {
  findByInvoiceNumber(invoiceNumber: string): Promise<InvoiceEntity | null>;
  findByCustomer(customerId: string, params?: PaginationParams): Promise<PaginatedResult<InvoiceEntity>>;
  findByShift(shiftId: string, params?: PaginationParams): Promise<PaginatedResult<InvoiceEntity>>;
  findByDateRange(range: DateRange, params?: PaginationParams): Promise<PaginatedResult<InvoiceEntity>>;
  getNextInvoiceNumber(): Promise<string>;
}

export interface IInvoiceItemRepository {
  create(item: Partial<InvoiceItemEntity>): Promise<InvoiceItemEntity>;
  findByInvoice(invoiceId: string): Promise<InvoiceItemEntity[]>;
  bulkCreate(items: Partial<InvoiceItemEntity>[]): Promise<InvoiceItemEntity[]>;
}

export interface IPaymentRepository {
  create(payment: Partial<PaymentEntity>): Promise<PaymentEntity>;
  findByInvoice(invoiceId: string): Promise<PaymentEntity[]>;
  findByShift(shiftId: string, params?: PaginationParams): Promise<PaginatedResult<PaymentEntity>>;
}

export interface IHeldOrderRepository extends IRepository<HeldOrderEntity> {
  findByReference(reference: string): Promise<HeldOrderEntity | null>;
  findActive(params?: PaginationParams): Promise<PaginatedResult<HeldOrderEntity>>;
  getNextReference(): Promise<string>;
}


