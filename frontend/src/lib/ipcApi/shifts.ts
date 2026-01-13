import { invoke as invokeIpc } from '@/lib/ipcClient';

const invoke = <T = any>(channel: string, ...args: any[]): Promise<T> => {
  // Convert args array to single payload object if provided
  const payload = args.length > 0 ? args[0] : undefined;
  return invokeIpc<T>(channel, payload);
};

export interface ShiftStatus {
  id: string;
  shiftNumber: number;
  status: string;
  openedAt: Date;
  openedBy: { id: string; username: string };
  closedBy: { id: string; username: string } | null;
  openingBalance: number;
  expectedCash: number;
  actualCash: number | null;
  closedAt: Date | null;
  notes: string | null;
  totalSales?: number;
  totalExpenses?: number;
  invoiceCount?: number;
  recentInvoices?: Array<{
    id: string;
    invoiceNumber: string;
    total: number;
    createdAt: Date;
    customer: { id: string; name: string } | null;
  }>;
  cashMovements?: Array<{
    id: string;
    type: string;
    amount: number;
    reason: string | null;
    createdAt: Date;
    createdBy: { id: string; username: string } | null;
  }>;
  totals?: {
    sales: number;
    salesByMethod: Record<string, number>;
    refunds: number;
    refundsByMethod: Record<string, number>;
    cashIn: number;
    cashOut: number;
    expenses: number;
  };
}

export interface ShiftReport {
  shiftId: string;
  shiftNumber: number;
  openedAt: Date;
  closedAt: Date | null;
  openedBy: { id: string; username: string };
  openingBalance: number;
  expectedCash: number;
  actualCash: number | null;
  totalSales: number;
  totalRefunds: number;
  totalCashIn: number;
  totalCashOut: number;
  netCash: number;
  expenses: Array<{ id: string; amount: number; description: string | null; category: string }>;
  cashMovements: Array<{ id: string; type: string; amount: number; reason: string | null }>;
}

export interface ShiftListItem {
  id: string;
  shiftNumber: number;
  status: string;
  openingBalance: number;
  expectedCash: number;
  actualCash: number | null;
  openedAt: Date;
  closedAt: Date | null;
  openedBy: { id: string; username: string };
  closedBy: { id: string; username: string } | null;
  notes: string | null;
  totalSales: number;
  totalExpenses: number;
  invoiceCount: number;
}

export interface ShiftsListResponse {
  shifts: ShiftListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const shiftsApi = {
  status: () => invoke<ShiftStatus | null>('shift:status'),
  start: (payload: { operatorId: string; openingBalance: number; notes?: string | null }) =>
    invoke<ShiftStatus>('shift:start', payload),
  end: (payload: { shiftId: string; operatorId: string; actualCash: number; notes?: string | null }) =>
    invoke<ShiftStatus | null>('shift:end', payload),
  cashIn: (payload: { shiftId: string; operatorId: string; amount: number; reason?: string | null }) =>
    invoke<ShiftStatus | null>('shift:cash-in', payload),
  cashOut: (payload: { shiftId: string; operatorId: string; amount: number; reason?: string | null }) =>
    invoke<ShiftStatus | null>('shift:cash-out', payload),
  report: (shiftId: string) => invoke<ShiftReport>('shift:report', { shiftId }),
  list: async (payload?: { page?: number; limit?: number; status?: string }) => {
    try {
      const result = await invoke<ShiftsListResponse>('shift:list', payload || {});
      // Ensure we always return a valid structure
      if (!result) {
        return {
          shifts: [],
          pagination: {
            page: payload?.page || 1,
            limit: payload?.limit || 20,
            total: 0,
            totalPages: 0,
          },
        };
      }
      return result;
    } catch (error) {
      console.error('Error in shiftsApi.list:', error);
      // Return empty structure on error instead of throwing
      return {
        shifts: [],
        pagination: {
          page: payload?.page || 1,
          limit: payload?.limit || 20,
          total: 0,
          totalPages: 0,
        },
      };
    }
  },
  
  // Legacy aliases for backward compatibility
  getCurrent: async () => {
    return invoke<ShiftStatus | null>('shift:status');
  },
  getStatus: async () => {
    return invoke<ShiftStatus | null>('shift:status');
  },
  open: async (data: { userId: string; openingBalance: number }) => {
    return invoke<ShiftStatus>('shift:start', {
      operatorId: data.userId,
      openingBalance: data.openingBalance,
    });
  },
  close: async (data: { shiftId: string; userId: string; closingBalance: number }) => {
    return invoke<ShiftStatus | null>('shift:end', {
      shiftId: data.shiftId,
      operatorId: data.userId,
      actualCash: data.closingBalance,
    });
  },
  get: async (id: string) => {
    return invoke<ShiftReport>('shift:report', { shiftId: id });
  },
};
