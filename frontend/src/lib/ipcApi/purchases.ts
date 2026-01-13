import { invoke } from '../ipcClient';

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  supplier: { id: string; name: string };
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  totalPaid?: number;
  remaining?: number;
  paymentStatus?: 'PAID' | 'PARTIAL' | 'UNPAID';
  createdAt: Date;
  items: PurchaseItem[];
  payments: PurchasePayment[];
}

export interface PurchaseListItem {
  id: string;
  invoiceNumber: string;
  supplier: { id: string; name: string };
  total: number;
  totalPaid: number;
  paymentStatus: 'PAID' | 'PARTIAL' | 'UNPAID';
  status: string;
  createdAt: Date;
}

export interface PurchaseItem {
  id: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  cost: number;
  landedCost: number;
}

export interface PurchasePayment {
  id: string;
  method: string;
  amount: number;
  reference?: string | null;
  createdAt: Date;
}

export const purchasesApi = {
  list: (filter?: {
    supplierId?: string | null;
    status?: string | null;
    from?: string | null;
    to?: string | null;
  }) => invoke<PurchaseListItem[]>('purchases:list', filter),
  get: (purchaseId: string) => invoke<PurchaseInvoice>('purchases:get', { purchaseId }),
  create: (payload: {
    supplierId: string;
    invoiceNumber?: string | null;
    status?: string;
    items: Array<{
      productId: string;
      variantId?: string | null;
      quantity: number;
      cost: number;
      landedCost?: number;
      metadata?: Record<string, unknown>;
    }>;
    notes?: string | null;
    payments?: Array<{ method: string; amount: number; reference?: string | null }>;
  }) => invoke<PurchaseInvoice>('purchases:create', payload),
  pay: (payload: {
    purchaseId: string;
    amount: number;
    method: string;
    reference?: string | null;
  }) => invoke<PurchaseInvoice>('purchases:pay', payload),
};

