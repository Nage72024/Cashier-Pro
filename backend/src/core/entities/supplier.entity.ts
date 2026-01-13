import { Decimal } from '../types/common.types';

export interface SupplierEntity {
  id: string;
  name: string;
  contact_info?: string | null;
  email?: string | null;
  phone?: string | null;
  tax_number?: string | null;
  address?: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface SupplierLedgerEntry {
  id: string;
  supplier_id: string;
  reference_id?: string | null;
  reference_type?: string | null;
  description?: string | null;
  debit: Decimal;
  credit: Decimal;
  balance: Decimal;
  created_at: Date;
}

export interface SupplierPaymentEntity {
  id: string;
  supplier_id: string;
  amount: Decimal;
  method: string;
  reference?: string | null;
  created_at: Date;
}

