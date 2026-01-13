import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '@/lib/ipcApi';
import { useCartStore } from '@/store/cartStore';

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();
  const clearCart = useCartStore((state) => state.clearCart);

  return useMutation({
    mutationFn: salesApi.createInvoice,
    onSuccess: () => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['shifts', 'status'] });
    },
  });
};

export const useHoldOrder = () => {
  const queryClient = useQueryClient();
  const clearCart = useCartStore((state) => state.clearCart);

  return useMutation({
    mutationFn: salesApi.hold,
    onSuccess: () => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['sales', 'held'] });
    },
  });
};

export const useHeldOrders = () => {
  return useQuery({
    queryKey: ['sales', 'held', 'list'],
    queryFn: () => salesApi.heldList(),
  });
};

export const useResumeHeldOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: salesApi.heldResume,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales', 'held'] });
    },
  });
};

export const useDeleteHeldOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { reference: string; actorId: string }) => salesApi.heldDelete(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales', 'held'] });
    },
  });
};

export const useCreateRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: salesApi.refund,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['shifts', 'status'] });
    },
  });
};

export const useInvoices = (params?: Parameters<typeof salesApi.list>[0]) => {
  return useQuery({
    queryKey: ['sales', 'invoices', params],
    queryFn: () => salesApi.list(params),
  });
};

export const useInvoice = (invoiceId: string | null) => {
  return useQuery({
    queryKey: ['sales', 'invoice', invoiceId],
    queryFn: () => salesApi.get(invoiceId!),
    enabled: !!invoiceId,
  });
};

export const useVoidInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { invoiceId: string; actorId: string; reason?: string | null }) =>
      salesApi.void(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales', 'invoices'] });
      queryClient.invalidateQueries({ queryKey: ['sales', 'invoice'] });
      queryClient.invalidateQueries({ queryKey: ['shifts', 'status'] });
    },
  });
};

