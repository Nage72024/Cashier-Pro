import { reportsService, DateRange } from '@/application/services/reports.service';

export const reportsIpcHandlers = [
  {
    channel: 'reports:sales',
    handler: async (_event: any, payload?: DateRange) => {
      return reportsService.sales(payload);
    },
  },
  {
    channel: 'reports:profit',
    handler: async (_event: any, payload?: DateRange) => {
      return reportsService.profit(payload);
    },
  },
  {
    channel: 'reports:item-movement',
    handler: async (_event: any, payload: { productId: string } & DateRange) => {
      const { productId, ...range } = payload;
      return reportsService.itemMovement(productId, range);
    },
  },
  {
    channel: 'reports:shifts',
    handler: async (_event: any, payload?: DateRange) => {
      return reportsService.shifts(payload);
    },
  },
  {
    channel: 'reports:customers',
    handler: async (_event: any, payload?: DateRange) => {
      return reportsService.customers(payload);
    },
  },
  {
    channel: 'reports:suppliers',
    handler: async (_event: any, payload?: DateRange) => {
      return reportsService.suppliers(payload);
    },
  },
  {
    channel: 'reports:stock',
    handler: async (
      _event: any,
      payload?: {
        locationId?: string | null;
        categoryId?: string | null;
        productId?: string | null;
        minQuantity?: number | null;
        maxQuantity?: number | null;
      },
    ) => {
      return reportsService.stock(payload);
    },
  },
  {
    channel: 'reports:purchases',
    handler: async (_event: any, payload?: DateRange) => {
      return reportsService.purchases(payload);
    },
  },
  {
    channel: 'reports:top-products',
    handler: async (_event: any, payload?: { limit?: number } & DateRange) => {
      const { limit, ...range } = payload || {};
      return reportsService.topProducts(range, limit ?? 20);
    },
  },
  {
    channel: 'reports:top-customers',
    handler: async (_event: any, payload?: { limit?: number } & DateRange) => {
      const { limit, ...range } = payload || {};
      return reportsService.topCustomers(range, limit ?? 20);
    },
  },
  {
    channel: 'reports:top-suppliers',
    handler: async (_event: any, payload?: { limit?: number } & DateRange) => {
      const { limit, ...range } = payload || {};
      return reportsService.topSuppliers(range, limit ?? 20);
    },
  },
  {
    channel: 'reports:inventory-movements',
    handler: async (_event: any, payload?: { productId?: string | null } & DateRange) => {
      const { productId, ...range } = payload || {};
      return reportsService.inventoryMovements(range, productId);
    },
  },
  {
    channel: 'dashboard:summary',
    handler: async () => {
      return reportsService.getDashboardSummary();
    },
  },
];

