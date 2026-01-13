import { IRepository } from './repository.interface';
import { CustomerEntity, CustomerLedgerEntry, CustomerPaymentEntity } from '../entities/customer.entity';
import { PaginationParams, PaginatedResult, Decimal } from '../types/common.types';

export interface ICustomerRepository extends IRepository<CustomerEntity> {
  findByPhone(phone: string): Promise<CustomerEntity | null>;
  findByEmail(email: string): Promise<CustomerEntity | null>;
  search(term: string, params?: PaginationParams): Promise<PaginatedResult<CustomerEntity>>;
  updateBalance(customerId: string, amount: Decimal): Promise<CustomerEntity>;
  updateLoyaltyPoints(customerId: string, points: Decimal): Promise<CustomerEntity>;
}

export interface ICustomerLedgerRepository {
  create(entry: Partial<CustomerLedgerEntry>): Promise<CustomerLedgerEntry>;
  findByCustomer(customerId: string, params?: PaginationParams): Promise<PaginatedResult<CustomerLedgerEntry>>;
  getBalance(customerId: string): Promise<Decimal>;
}

export interface ICustomerPaymentRepository {
  create(payment: Partial<CustomerPaymentEntity>): Promise<CustomerPaymentEntity>;
  findByCustomer(customerId: string, params?: PaginationParams): Promise<PaginatedResult<CustomerPaymentEntity>>;
}


