import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/lib/ipcApi';

export const useSalesReport = (filter?: Parameters<typeof reportsApi.sales>[0]) => {
  return useQuery({
    queryKey: ['reports', 'sales', filter],
    queryFn: () => reportsApi.sales(filter),
  });
};

export const useProfitReport = (filter?: Parameters<typeof reportsApi.profit>[0]) => {
  return useQuery({
    queryKey: ['reports', 'profit', filter],
    queryFn: () => reportsApi.profit(filter),
  });
};

export const useItemMovementReport = (filter: Parameters<typeof reportsApi.itemMovement>[0]) => {
  return useQuery({
    queryKey: ['reports', 'item-movement', filter],
    queryFn: () => reportsApi.itemMovement(filter),
    enabled: !!filter.productId,
  });
};

export const useShiftsReport = (filter?: Parameters<typeof reportsApi.shifts>[0]) => {
  return useQuery({
    queryKey: ['reports', 'shifts', filter],
    queryFn: () => reportsApi.shifts(filter),
  });
};

export const useCustomersReport = (filter?: Parameters<typeof reportsApi.customers>[0]) => {
  return useQuery({
    queryKey: ['reports', 'customers', filter],
    queryFn: () => reportsApi.customers(filter),
  });
};

export const useSuppliersReport = (filter?: Parameters<typeof reportsApi.suppliers>[0]) => {
  return useQuery({
    queryKey: ['reports', 'suppliers', filter],
    queryFn: () => reportsApi.suppliers(filter),
  });
};

export const useStockReport = (filter?: Parameters<typeof reportsApi.stock>[0]) => {
  return useQuery({
    queryKey: ['reports', 'stock', filter],
    queryFn: () => reportsApi.stock(filter),
  });
};

export const usePurchasesReport = (filter?: Parameters<typeof reportsApi.purchases>[0]) => {
  return useQuery({
    queryKey: ['reports', 'purchases', filter],
    queryFn: () => reportsApi.purchases(filter),
  });
};

export const useTopProductsReport = (filter?: Parameters<typeof reportsApi.topProducts>[0]) => {
  return useQuery({
    queryKey: ['reports', 'top-products', filter],
    queryFn: () => reportsApi.topProducts(filter),
  });
};

export const useTopCustomersReport = (filter?: Parameters<typeof reportsApi.topCustomers>[0]) => {
  return useQuery({
    queryKey: ['reports', 'top-customers', filter],
    queryFn: () => reportsApi.topCustomers(filter),
  });
};

export const useTopSuppliersReport = (filter?: Parameters<typeof reportsApi.topSuppliers>[0]) => {
  return useQuery({
    queryKey: ['reports', 'top-suppliers', filter],
    queryFn: () => reportsApi.topSuppliers(filter),
  });
};

export const useInventoryMovementsReport = (filter?: Parameters<typeof reportsApi.inventoryMovements>[0]) => {
  return useQuery({
    queryKey: ['reports', 'inventory-movements', filter],
    queryFn: () => reportsApi.inventoryMovements(filter),
  });
};

export const useDashboardSummary = () => {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => reportsApi.dashboardSummary(),
    refetchInterval: 60000, // Refetch every minute
  });
};

