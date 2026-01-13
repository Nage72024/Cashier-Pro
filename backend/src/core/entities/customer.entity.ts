import { Decimal } from '../types/common.types';

export interface CustomerEntity {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  opening_balance: Decimal;
  credit_limit: Decimal;
  loyalty_points: Decimal;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface CustomerLedgerEntry {
  id: string;
  customer_id: string;
  reference_id?: string | null;
  reference_type?: string | null;
  description?: string | null;
  debit: Decimal;
  credit: Decimal;
  balance: Decimal;
  created_at: Date;
}

export interface CustomerPaymentEntity {
  id: string;
  customer_id: string;
  amount: Decimal;
  method: string;
  reference?: string | null;
  created_at: Date;
}


