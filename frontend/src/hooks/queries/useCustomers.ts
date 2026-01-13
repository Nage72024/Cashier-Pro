import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '@/lib/ipcApi';

export const useCustomers = () => {
  return useQuery({
    queryKey: ['customers', 'list'],
    queryFn: () => customersApi.list(),
  });
};

export const useCreateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: customersApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

export const useUpdateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: customersApi.update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: customersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

export const useCustomerLedger = (
  filter: Parameters<typeof customersApi.ledger>[0],
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ['customers', 'ledger', filter],
    queryFn: () => customersApi.ledger(filter),
    enabled: options?.enabled ?? !!filter.customerId,
  });
};

export const useCustomerPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: customersApi.pay,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

export const useCustomer = (customerId: string | undefined, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['customers', 'get', customerId],
    queryFn: () => customersApi.get(customerId!),
    enabled: (options?.enabled ?? true) && !!customerId,
  });
};

export const useCustomerInvoices = (customerId: string | undefined, limit?: number) => {
  return useQuery({
    queryKey: ['customers', 'invoices', customerId, limit],
    queryFn: () => customersApi.invoices(customerId!, limit),
    enabled: !!customerId,
  });
};

export const useCustomerPayments = (customerId: string | undefined, limit?: number) => {
  return useQuery({
    queryKey: ['customers', 'payments', customerId, limit],
    queryFn: () => customersApi.payments(customerId!, limit),
    enabled: !!customerId,
  });
};

