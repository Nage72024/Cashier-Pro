import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { stockApi } from '@/lib/ipcApi';

export const useStockCountSessions = (filter?: Parameters<typeof stockApi.countList>[0]) => {
  return useQuery({
    queryKey: ['stock', 'count', 'sessions', filter],
    queryFn: () => stockApi.countList(filter),
  });
};

export const useStartStockCount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: stockApi.countStart,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock', 'count'] }),
  });
};

export const useRecordStockCount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: stockApi.countRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock', 'count'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
};

export const useCompleteStockCount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: stockApi.countComplete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock', 'count'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
    },
  });
};

export const useLockStocktake = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: stockApi.countLock,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock', 'count'] }),
  });
};

export const useUnlockStocktake = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: stockApi.countUnlock,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock', 'count'] }),
  });
};
