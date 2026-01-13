import { invoke } from '@/lib/ipcClient';

export type CheckoutItem = {
  productId: string;
  variantId?: string | null;
  name: string;
  price: number;
  quantity: number;
  discount?: number;
  note?: string;
  modifiers?: Array<{
    id: string;
    name: string;
    additionalPrice: number;
  }>;
};

export type PaymentLine = {
  method: string;
  amount: number;
  reference?: string;
};

export interface InvoiceListItem {
  id: string;
  invoiceNumber: string;
  total: number;
  status: string;
  createdAt: Date;
  customer: {
    id: string;
    name: string;
  } | null;
}

export interface InvoiceListResponse {
  items: InvoiceListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InvoiceItem {
  id: string;
  productId: string;
  product: {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
  };
  variantId: string | null;
  serialId: string | null;
  quantity: number;
  price: number;
  cost: number;
  modifiers: Array<{
    id: string;
    name: string;
    additionalPrice: number;
  }> | null;
}

export interface InvoicePayment {
  id: string;
  method: string;
  amount: number;
  reference: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: string;
  status: string;
  storeMode: string;
  subtotal: number;
  tax: number;
  total: number;
  pointsEarned: number;
  pointsRedeemed: number;
  createdAt: Date;
  updatedAt: Date;
  customer: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
  } | null;
  items: InvoiceItem[];
  payments: InvoicePayment[];
}

export type InvoiceListParams = {
  customerId?: string | null;
  shiftId?: string | null;
  from?: string | null;
  to?: string | null;
  limit?: number;
  page?: number;
};

export const salesApi = {
  createInvoice: (payload: {
    storeMode: string;
    type: string;
    customerId?: string | null;
    items: CheckoutItem[];
    payments: PaymentLine[];
    shiftId?: string | null;
    actorId?: string;
    generalDiscount?: number;
  }) => invoke<{ invoiceId: string; invoiceNumber: string; total: number }>('sales:create-invoice', payload),
  
  hold: (payload: {
    items: CheckoutItem[];
    payments: PaymentLine[];
    customerId?: string | null;
    shiftId?: string | null;
    actorId: string;
    generalDiscount?: number;
  }) => invoke<{ id: string; reference: string }>('sales:hold', payload),
  
  heldList: () => invoke<any[]>('sales:held:list'),
  
  heldResume: (reference: string) => invoke<any>('sales:held:resume', { reference }),
  
  heldDelete: (payload: { reference: string; actorId: string }) => invoke<void>('sales:held:delete', payload),
  
  refund: (payload: {
    invoiceId: string;
    items: Array<{ invoiceItemId: string; quantity: number; amount: number }>;
    payments: PaymentLine[];
    reason?: string;
    actorId: string;
    shiftId?: string | null;
  }) => invoke<{ refundId: string; total: number }>('sales:refund', payload),
  
  list: (params?: InvoiceListParams) => invoke<InvoiceListResponse>('sales:list', params ?? {}),
  
  get: (invoiceId: string) => invoke<Invoice>('sales:get', { invoiceId }),
  
  void: (payload: { invoiceId: string; actorId: string; reason?: string | null }) =>
    invoke<{ success: boolean; invoiceId: string }>('sales:void', payload),
};

