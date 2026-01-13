import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { catalogApi } from '@/lib/ipcApi';

export const useCatalogSearch = (term?: string, limit?: number) => {
  return useQuery({
    queryKey: ['catalog', 'search', term, limit],
    queryFn: () => catalogApi.search(term, limit),
    enabled: term !== undefined && term.length > 0,
  });
};

export const useCatalogCategories = (params?: { actorId: string; search?: string }) => {
  return useQuery({
    queryKey: ['catalog', 'categories', params],
    queryFn: () => catalogApi.categories(params!),
    enabled: !!params?.actorId,
  });
};

export const useProducts = (params: Parameters<typeof catalogApi.list>[0]) => {
  return useQuery({
    queryKey: ['catalog', 'products', params],
    queryFn: () => catalogApi.list(params),
    enabled: !!params?.actorId,
    placeholderData: (previousData) => previousData,
  });
};

export const useProduct = (productId: string | null) => {
  return useQuery({
    queryKey: ['catalog', 'product', productId],
    queryFn: () => catalogApi.get(productId!),
    enabled: !!productId,
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: catalogApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'search'] });
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: catalogApi.update,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'product', variables.productId] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'search'] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: catalogApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'search'] });
    },
  });
};

export const useUploadProductImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: catalogApi.uploadImage,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'product', variables.productId] });
    },
  });
};

export const useCreateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: catalogApi.createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'categories'] });
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: catalogApi.updateCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'categories'] });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: catalogApi.deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'categories'] });
    },
  });
};

