import { Decimal } from '../types/common.types';

export interface PurchaseInvoiceEntity {
  id: string;
  supplier_id: string;
  invoice_number: string;
  status: 'DRAFT' | 'APPROVED' | 'RECEIVED';
  subtotal: Decimal;
  tax: Decimal;
  total: Decimal;
  created_at: Date;
  updated_at: Date;
  received_at?: Date | null;
}

export interface PurchaseItemEntity {
  id: string;
  purchase_id: string;
  product_id: string;
  variant_id?: string | null;
  quantity: number;
  cost: Decimal;
  landed_cost: Decimal;
  metadata?: string | null;
}

export interface PurchasePaymentEntity {
  id: string;
  purchase_id: string;
  amount: Decimal;
  method: string;
  reference?: string | null;
  created_at: Date;
}


