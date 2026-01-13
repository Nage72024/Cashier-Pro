import { IRepository } from './repository.interface';
import { SupplierEntity, SupplierLedgerEntry, SupplierPaymentEntity } from '../entities/supplier.entity';
import { PaginationParams, PaginatedResult, Decimal } from '../types/common.types';

export interface ISupplierRepository extends IRepository<SupplierEntity> {
  findByPhone(phone: string): Promise<SupplierEntity | null>;
  findByEmail(email: string): Promise<SupplierEntity | null>;
  search(term: string, params?: PaginationParams): Promise<PaginatedResult<SupplierEntity>>;
}

export interface ISupplierLedgerRepository {
  create(entry: Partial<SupplierLedgerEntry>): Promise<SupplierLedgerEntry>;
  findBySupplier(supplierId: string, params?: PaginationParams): Promise<PaginatedResult<SupplierLedgerEntry>>;
  getBalance(supplierId: string): Promise<Decimal>;
}

export interface ISupplierPaymentRepository {
  create(payment: Partial<SupplierPaymentEntity>): Promise<SupplierPaymentEntity>;
  findBySupplier(supplierId: string, params?: PaginationParams): Promise<PaginatedResult<SupplierPaymentEntity>>;
}

