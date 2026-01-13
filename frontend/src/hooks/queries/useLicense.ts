import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { licensingApi, type LicenseStatus, type GenerateKeyPayload, type ActivationKeyRecord } from '@/lib/ipcApi/licensing';

export const useLicenseStatus = () => {
  return useQuery({
    queryKey: ['license', 'status'],
    queryFn: () => licensingApi.status(),
  });
};

export const useActivateLicense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (activationKey: string) => licensingApi.activate(activationKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['license'] });
    },
  });
};

export const useChangeActivationKey = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (activationKey: string) => licensingApi.changeKey(activationKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['license'] });
    },
  });
};

export const useReactivateLicense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (activationKey: string) => licensingApi.reactivate(activationKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['license'] });
    },
  });
};

export const useGenerateActivationKey = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: GenerateKeyPayload) => licensingApi.generateKey(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activation-keys'] });
    },
  });
};

export const useActivationKeys = () => {
  return useQuery({
    queryKey: ['activation-keys'],
    queryFn: () => licensingApi.getAllKeys(),
  });
};

export const useSearchActivationKeys = (query: string) => {
  return useQuery({
    queryKey: ['activation-keys', 'search', query],
    queryFn: () => licensingApi.searchKeys(query),
    enabled: query.length > 0,
  });
};

