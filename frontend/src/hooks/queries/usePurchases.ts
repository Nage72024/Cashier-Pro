import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '@/lib/ipcApi';

export const usePurchases = (filter?: Parameters<typeof purchasesApi.list>[0]) => {
  return useQuery({
    queryKey: ['purchases', 'list', filter],
    queryFn: () => purchasesApi.list(filter),
  });
};

export const usePurchase = (purchaseId: string | undefined, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['purchases', 'get', purchaseId],
    queryFn: () => purchasesApi.get(purchaseId!),
    enabled: (options?.enabled ?? true) && !!purchaseId,
  });
};

export const useCreatePurchase = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: purchasesApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchases'] }),
  });
};

export const usePurchasePayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: purchasesApi.pay,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchases'] }),
  });
};

