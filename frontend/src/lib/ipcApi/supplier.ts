import { invoke } from '../ipcClient';

export interface Supplier {
  id: string;
  name: string;
  contactInfo?: string | null;
  email?: string | null;
  phone?: string | null;
  taxNumber?: string | null;
  address?: string | null;
  balance: number;
  openingBalance: number;
  totalPurchases: number;
  totalPayments: number;
  lastPurchase?: {
    id: string;
    invoiceNumber: string;
    total: number;
    status: string;
    createdAt: Date;
  } | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface SupplierPurchase {
  id: string;
  invoiceNumber: string;
  total: number;
  status: string;
  createdAt: Date;
}

export interface SupplierLedgerEntry {
  id: string;
  description?: string | null;
  debit: number;
  credit: number;
  balance: number;
  createdAt: Date;
}

export const suppliersApi = {
  list: () => invoke<Supplier[]>('suppliers:list'),
  
  get: (supplierId: string) => invoke<Supplier>('suppliers:get', { supplierId }),
  
  create: (payload: {
    name: string;
    contactInfo?: string | null;
    email?: string | null;
    phone?: string | null;
    taxNumber?: string | null;
    address?: string | null;
    openingBalance?: number;
    createdBy: string;
  }) => invoke<Supplier[]>('suppliers:create', payload),
  
  update: (payload: {
    id: string;
    name?: string;
    contactInfo?: string | null;
    email?: string | null;
    phone?: string | null;
    taxNumber?: string | null;
    address?: string | null;
    updatedBy: string;
  }) => invoke<Supplier[]>('suppliers:update', payload),
  
  delete: (payload: { id: string; deletedBy: string }) =>
    invoke<Supplier>('suppliers:delete', payload),
  
  ledger: (filter: { supplierId: string; from?: string | null; to?: string | null; limit?: number }) =>
    invoke<SupplierLedgerEntry[]>('suppliers:ledger', filter),
  
  purchases: (supplierId: string, limit?: number) =>
    invoke<SupplierPurchase[]>('suppliers:purchases', { supplierId, limit }),
  
  pay: (payload: {
    supplierId: string;
    amount: number;
    method: string;
    reference?: string | null;
    note?: string | null;
    recordedBy: string;
    shiftId?: string | null;
  }) => invoke<Supplier>('suppliers:pay', payload),
};

