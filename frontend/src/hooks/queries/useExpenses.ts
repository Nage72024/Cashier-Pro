import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { expensesApi } from '@/lib/ipcApi';

export const useExpenses = (filter?: Parameters<typeof expensesApi.list>[0]) => {
  return useQuery({
    queryKey: ['expenses', 'list', filter],
    queryFn: () => expensesApi.list(filter),
  });
};

export const useExpenseCategories = () => {
  return useQuery({
    queryKey: ['expenses', 'categories'],
    queryFn: () => expensesApi.categories(),
  });
};

export const useCreateExpense = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: expensesApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  });
};

export const useUpdateExpense = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: expensesApi.update,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  });
};

export const useDeleteExpense = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: expensesApi.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  });
};

export const useSaveExpenseCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: expensesApi.categorySave,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses', 'categories'] }),
  });
};

export const useDeleteExpenseCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: expensesApi.categoryDelete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses', 'categories'] }),
  });
};

