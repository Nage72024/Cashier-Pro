import { invoke } from '../ipcClient';

export interface SalesReport {
  totalSales: number;
  totalTax: number;
  totalItems: number;
  sales: Array<{
    id: string;
    invoiceNumber: string;
    type: string;
    total: number;
    tax: number;
    customerName: string;
    shiftNumber: number | null;
    createdAt: Date;
    items: Array<{
      productName: string;
      variant: string | null;
      quantity: number;
      price: number;
    }>;
  }>;
}

export interface ProfitReport {
  totalProfit: number;
  totalSales: number;
  totalCost: number;
  items: Array<{
    productName: string;
    variant: string | null;
    quantity: number;
    salesPrice: number;
    costPrice: number;
    profit: number;
  }>;
}

export interface ItemMovementReport {
  id: string;
  productName: string;
  variant: string | null;
  quantity: number;
  type: string;
  referenceId: string | null;
  createdAt: Date;
}

export interface ShiftReport {
  id: string;
  shiftNumber: number;
  status: string;
  openedAt: Date;
  closedAt: Date | null;
  openedBy: string;
  closedBy: string | null;
  openingBalance: number;
  expectedCash: number;
  actualCash: number | null;
  totalSales: number;
  totalRefunds: number;
  totalCashIn: number;
  totalCashOut: number;
  netCash: number;
}

export interface PurchasesReport {
  summary: {
    totalPurchases: number;
    totalPaid: number;
    totalItems: number;
  };
  purchases: Array<{
    id: string;
    invoiceNumber: string;
    supplierId: string;
    supplierName: string;
    status: string;
    subtotal: number;
    tax: number;
    total: number;
    totalPaid: number;
    itemsCount: number;
    totalQuantity: number;
    createdAt: Date;
  }>;
}

export interface TopProduct {
  productId: string;
  productName: string;
  categoryId: string | null;
  categoryName: string | null;
  variantId: string | null;
  variantInfo: string | null;
  totalQuantity: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
}

export interface TopCustomer {
  customerId: string;
  customerName: string;
  phone: string | null;
  totalPurchases: number;
  totalAmount: number;
  invoicesCount: number;
}

export interface TopSupplier {
  supplierId: string;
  supplierName: string;
  phone: string | null;
  totalPurchases: number;
  totalAmount: number;
  invoicesCount: number;
}

export interface InventoryMovementReportItem {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  categoryId: string | null;
  categoryName: string | null;
  variantId: string | null;
  variantInfo: string | null;
  quantity: number;
  type: string;
  refId: string | null;
  createdAt: Date;
}

export interface CustomerReportEntry {
  id: string;
  customer: string;
  description: string | null;
  debit: number;
  credit: number;
  balance: number;
  referenceType: string | null;
  createdAt: Date;
}

export interface SupplierReportEntry {
  id: string;
  supplier: string;
  description: string | null;
  debit: number;
  credit: number;
  balance: number;
  referenceType: string | null;
  createdAt: Date;
}

export interface SalesReportData {
  revenueByStatus: Array<{
    status: string;
    total: number;
    subtotal: number;
    tax: number;
  }>;
  paymentsByMethod: Array<{
    method: string;
    amount: number;
  }>;
  dailySales: Array<{
    date: string;
    total: number;
    count: number;
  }>;
  monthlySales: Array<{
    month: string;
    total: number;
    count: number;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    total: number;
    subtotal: number;
    tax: number;
    status: string;
    customer: {
      id: string;
      name: string;
    } | null;
    itemsCount: number;
    totalQuantity: number;
    createdAt: Date;
  }>;
}

export interface DashboardSummary {
  sales: {
    today: {
      total: number;
      count: number;
    };
    month: {
      total: number;
      count: number;
    };
  };
  expenses: {
    today: {
      total: number;
      count: number;
    };
    month: {
      total: number;
      count: number;
    };
  };
  inventory: {
    lowStockCount: number;
  };
  customers: {
    total: number;
  };
  suppliers: {
    total: number;
  };
  recentInvoices: Array<{
    id: string;
    invoiceNumber: string;
    total: number;
    status: string;
    customer: {
      id: string;
      name: string;
    } | null;
    createdAt: Date;
  }>;
}

export const reportsApi = {
  sales: (filter?: {
    from?: string | null;
    to?: string | null;
  }) => invoke<SalesReportData>('reports:sales', filter),
  profit: (filter?: {
    from?: string | null;
    to?: string | null;
    productId?: string | null;
    categoryId?: string | null;
  }) => invoke<ProfitReport>('reports:profit', filter),
  itemMovement: (filter: {
    productId: string;
    variantId?: string | null;
    from?: string | null;
    to?: string | null;
  }) => invoke<ItemMovementReport[]>('reports:item-movement', filter),
  shifts: (filter?: {
    from?: string | null;
    to?: string | null;
    shiftId?: string | null;
    operatorId?: string | null;
    status?: string | null;
  }) => invoke<ShiftReport[]>('reports:shifts', filter),
  customers: (filter?: {
    customerId?: string | null;
    from?: string | null;
    to?: string | null;
  }) => invoke<CustomerReportEntry[]>('reports:customers', filter),
  suppliers: (filter?: {
    supplierId?: string | null;
    from?: string | null;
    to?: string | null;
  }) => invoke<SupplierReportEntry[]>('reports:suppliers', filter),
  stock: (filter?: {
    locationId?: string | null;
    categoryId?: string | null;
    productId?: string | null;
    minQuantity?: number;
    maxQuantity?: number;
  }) => invoke<any[]>('reports:stock', filter),
  purchases: (filter?: {
    from?: string | null;
    to?: string | null;
  }) => invoke<PurchasesReport>('reports:purchases', filter),
  topProducts: (filter?: {
    from?: string | null;
    to?: string | null;
    limit?: number;
  }) => invoke<TopProduct[]>('reports:top-products', filter),
  topCustomers: (filter?: {
    from?: string | null;
    to?: string | null;
    limit?: number;
  }) => invoke<TopCustomer[]>('reports:top-customers', filter),
  topSuppliers: (filter?: {
    from?: string | null;
    to?: string | null;
    limit?: number;
  }) => invoke<TopSupplier[]>('reports:top-suppliers', filter),
  inventoryMovements: (filter?: {
    from?: string | null;
    to?: string | null;
    productId?: string | null;
  }) => invoke<InventoryMovementReportItem[]>('reports:inventory-movements', filter),
  dashboardSummary: () => invoke<DashboardSummary>('dashboard:summary'),
};

