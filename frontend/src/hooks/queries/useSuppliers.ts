import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { suppliersApi } from '@/lib/ipcApi';

export const useSuppliers = () => {
  return useQuery({
    queryKey: ['suppliers', 'list'],
    queryFn: () => suppliersApi.list(),
  });
};

export const useSupplier = (supplierId: string | undefined, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['suppliers', 'get', supplierId],
    queryFn: () => suppliersApi.get(supplierId!),
    enabled: (options?.enabled ?? true) && !!supplierId,
  });
};

export const useCreateSupplier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: suppliersApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });
};

export const useUpdateSupplier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: suppliersApi.update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });
};

export const useDeleteSupplier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: suppliersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });
};

export const useSupplierLedger = (
  filter: Parameters<typeof suppliersApi.ledger>[0],
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ['suppliers', 'ledger', filter],
    queryFn: () => suppliersApi.ledger(filter),
    enabled: options?.enabled ?? !!filter.supplierId,
  });
};

export const useSupplierPurchases = (supplierId: string | undefined, limit?: number) => {
  return useQuery({
    queryKey: ['suppliers', 'purchases', supplierId, limit],
    queryFn: () => suppliersApi.purchases(supplierId!, limit),
    enabled: !!supplierId,
  });
};

export const useSupplierPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: suppliersApi.pay,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });
};

