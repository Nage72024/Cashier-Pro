// Decimal type (for financial calculations)
import { Decimal as PrismaDecimal } from '@prisma/client/runtime/library';
export type Decimal = PrismaDecimal | number;

// Pagination
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Date Range
export interface DateRange {
  from: Date;
  to: Date;
}

// Store Mode
export type StoreMode = 'Retail' | 'Wholesale' | 'Fashion' | 'Tech' | 'Restaurant';

// Enums
export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum ProductStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
}

export enum ProductType {
  STANDARD = 'STANDARD',
  VARIANT = 'VARIANT',
  SERIAL = 'SERIAL',
}

export enum InvoiceType {
  SALE = 'SALE',
  RETURN = 'RETURN',
}

export enum InvoiceStatus {
  DRAFT = 'DRAFT',
  PAID = 'PAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  CANCELLED = 'CANCELLED',
}

export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  CREDIT = 'CREDIT',
}

export enum ShiftStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
}

export enum StockMovementType {
  IN = 'IN',
  OUT = 'OUT',
  ADJUSTMENT = 'ADJUSTMENT',
  TRANSFER = 'TRANSFER',
}

export enum LicensePlanType {
  TRIAL = 'TRIAL',
  DAILY = 'DAILY',
  YEARLY = 'YEARLY',
  THREE_YEARS = 'THREE_YEARS',
  LIFETIME = 'LIFETIME',
}

