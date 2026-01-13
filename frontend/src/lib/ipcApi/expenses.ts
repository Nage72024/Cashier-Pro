import { invoke } from '../ipcClient';

export interface ExpenseCategory {
  id: string;
  name: string;
  type: string;
  description?: string | null;
}

export interface ExpenseEntry {
  id: string;
  amount: number;
  description?: string | null;
  paidAt: Date;
  category: { id: string; name: string } | null;
  shift: { id: string; number: number; status: string } | null;
  recordedBy: string | null;
}

export const expensesApi = {
  list: (filter?: {
    from?: string | null;
    to?: string | null;
    shiftId?: string | null;
    categoryId?: string | null;
  }) => invoke<ExpenseEntry[]>('expenses:list', filter),
  create: (payload: {
    categoryId: string;
    amount: number;
    description?: string | null;
    paidAt?: string | null;
    shiftId?: string | null;
    recordedBy: string;
    cashMovement?: { operatorId: string; reason?: string | null };
  }) => invoke<ExpenseEntry[]>('expenses:create', payload),
  update: (payload: {
    id: string;
    categoryId?: string;
    amount?: number;
    description?: string | null;
    paidAt?: string | null;
    shiftId?: string | null;
    updatedBy: string;
  }) => invoke<ExpenseEntry[]>('expenses:update', payload),
  delete: (payload: { id: string; deletedBy?: string }) => invoke<ExpenseEntry[]>('expenses:delete', { id: payload.id }),
  categories: () => invoke<ExpenseCategory[]>('expenses:categories'),
  categorySave: (payload: {
    id?: string;
    name: string;
    type?: string;
    description?: string | null;
    actorId: string;
  }) => invoke<ExpenseCategory[]>('expenses:category:save', payload),
  categoryDelete: (payload: { categoryId: string; actorId: string }) =>
    invoke<ExpenseCategory[]>('expenses:category:delete', payload),
};

