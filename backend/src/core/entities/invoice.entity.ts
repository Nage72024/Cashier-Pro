import { Decimal, InvoiceType, InvoiceStatus, StoreMode } from '../types/common.types';

export interface InvoiceEntity {
  id: string;
  invoice_number: string;
  type: InvoiceType;
  status: InvoiceStatus;
  store_mode: StoreMode;
  subtotal: Decimal;
  tax: Decimal;
  general_discount: Decimal;
  total: Decimal;
  points_earned: Decimal;
  points_redeemed: Decimal;
  customer_id?: string | null;
  shift_id?: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface InvoiceItemEntity {
  id: string;
  invoice_id: string;
  product_id: string;
  variant_id?: string | null;
  serial_id?: string | null;
  quantity: number;
  price: Decimal;
  cost: Decimal;
  discount: Decimal;
  modifiers_json?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PaymentEntity {
  id: string;
  invoice_id: string;
  shift_id?: string | null;
  method: string;
  amount: Decimal;
  reference?: string | null;
  metadata?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface HeldOrderEntity {
  id: string;
  reference: string;
  status: 'ACTIVE' | 'RESUMED' | 'CANCELLED';
  payload_json: string;
  total: Decimal;
  customer_id?: string | null;
  shift_id?: string | null;
  created_by: string;
  updated_by?: string | null;
  created_at: Date;
  updated_at: Date;
}


