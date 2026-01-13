import { invoke } from '../ipcClient';

export interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  opening_balance: number;
  credit_limit: number;
  loyalty_points: number;
  balance: number;
  totalPurchases: number;
  totalPayments: number;
  accountStatus: 'GOOD' | 'OVERDUE' | 'LIMIT_EXCEEDED';
  created_at?: Date;
  updated_at?: Date;
}

export interface CustomerInvoice {
  id: string;
  invoiceNumber: string;
  total: number;
  status: string;
  createdAt: Date;
}

export interface CustomerLedgerEntry {
  id: string;
  description?: string | null;
  debit: number;
  credit: number;
  balance: number;
  createdAt: Date;
}

export interface CustomerPayment {
  id: string;
  amount: number;
  method: string;
  reference?: string | null;
  createdAt: Date;
}

export const customersApi = {
  list: () => invoke<Customer[]>('customers:list'),
  
  get: (customerId: string) => invoke<Customer>('customers:get', { customerId }),
  
  create: (payload: {
    name: string;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    openingBalance?: number;
    creditLimit?: number;
    password?: string | null;
    createdBy: string;
  }) => invoke<Customer[]>('customers:create', payload),
  
  update: (payload: {
    id: string;
    name?: string;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    creditLimit?: number;
    updatedBy: string;
  }) => invoke<Customer[]>('customers:update', payload),
  
  delete: (payload: { id: string; deletedBy: string }) => 
    invoke<Customer>('customers:delete', payload),
  
  ledger: (filter: { customerId: string; from?: string | null; to?: string | null }) =>
    invoke<CustomerLedgerEntry[]>('customers:ledger', filter),
  
  invoices: (customerId: string, limit?: number) =>
    invoke<CustomerInvoice[]>('customers:invoices', { customerId, limit }),
  
  payments: (customerId: string, limit?: number) =>
    invoke<CustomerPayment[]>('customers:payments', { customerId, limit }),
  
  pay: (payload: {
    customerId: string;
    amount: number;
    method: string;
    reference?: string | null;
    note?: string | null;
    recordedBy: string;
    shiftId?: string | null;
  }) => invoke<Customer>('customers:pay', payload),
};
