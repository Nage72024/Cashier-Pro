import type { IpcMainInvokeEvent } from 'electron';
import {
  expensesService,
  type CreateExpensePayload,
  type DeleteExpensePayload,
  type ExpenseFilter,
  type UpdateExpensePayload,
} from './expenses.service';
import { checkLicenseExpiration } from '@/common/license-check';

type IpcHandler = {
  channel: string;
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<any>;
};

export const buildExpenseHandlers = (): IpcHandler[] => [
  {
    channel: 'expenses:list',
    handler: async (_event, payload) => expensesService.listExpenses(payload as ExpenseFilter | undefined),
  },
  {
    channel: 'expenses:create',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return expensesService.createExpense(payload as CreateExpensePayload);
    },
  },
  {
    channel: 'expenses:update',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return expensesService.updateExpense(payload as UpdateExpensePayload);
    },
  },
  {
    channel: 'expenses:delete',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return expensesService.deleteExpense(payload as DeleteExpensePayload);
    },
  },
  {
    channel: 'expenses:categories',
    handler: async () => expensesService.listCategories(),
  },
  {
    channel: 'expenses:category:save',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return expensesService.saveCategory(payload as { id?: string; name: string; type?: string; description?: string | null });
    },
  },
  {
    channel: 'expenses:category:delete',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return expensesService.deleteCategory((payload as { id: string }).id);
    },
  },
];

