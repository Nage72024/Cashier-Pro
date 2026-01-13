import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryApi, type ListMovementsParams, type ListStockParams, type StockMovementType } from '@/lib/ipcApi/inventory';

export const useStockList = (params?: ListStockParams) => {
  return useQuery({
    queryKey: ['inventory', 'list', params],
    queryFn: () => inventoryApi.list(params),
  });
};

export const useStockMovements = (params?: {
  productId?: string;
  variantId?: string | null;
  type?: StockMovementType | null;
  from?: string | null;
  to?: string | null;
  refId?: string | null;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ['inventory', 'movements', params],
    queryFn: () => inventoryApi.movements(params),
  });
};

export const useStockMovementsGlobal = (params?: ListMovementsParams) => {
  return useQuery({
    queryKey: ['inventory', 'movements', 'global', params],
    queryFn: () => inventoryApi.movementsAll(params),
  });
};

export const useLowStockProducts = (params?: {
  categoryId?: string | null;
  search?: string | null;
  page?: number;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ['inventory', 'low-stock', params],
    queryFn: () => inventoryApi.lowStock(params),
  });
};

export const useStockLevels = (productId: string) => {
  return useQuery({
    queryKey: ['inventory', 'levels', productId],
    queryFn: () => inventoryApi.levels(productId),
    enabled: !!productId,
  });
};

export const useAdjustStock = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: inventoryApi.adjust,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
      if (variables.productId) {
        queryClient.invalidateQueries({ queryKey: ['inventory', 'levels', variables.productId] });
        queryClient.invalidateQueries({ queryKey: ['inventory', 'movements', { productId: variables.productId }] });
      }
    },
  });
};

