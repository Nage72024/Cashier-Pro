import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  securityApi,
  type SecuritySettings,
  type UpdateSecuritySettingsPayload,
  type LoginAttempt,
} from '@/lib/ipcApi/security';

export const useSecuritySettings = () => {
  return useQuery({
    queryKey: ['security', 'settings'],
    queryFn: () => securityApi.getSettings(),
  });
};

export const useUpdateSecuritySettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSecuritySettingsPayload) =>
      securityApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security'] });
    },
  });
};

export const usePinSettings = () => {
  return useQuery({
    queryKey: ['security', 'pinSettings'],
    queryFn: () => securityApi.getPinSettings(),
  });
};

export const useSessionSettings = () => {
  return useQuery({
    queryKey: ['security', 'sessionSettings'],
    queryFn: () => securityApi.getSessionSettings(),
  });
};

export const useEncryptionStatus = () => {
  return useQuery({
    queryKey: ['security', 'encryption'],
    queryFn: () => securityApi.getEncryptionStatus(),
  });
};

export const useRegenerateEncryptionKeys = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => securityApi.regenerateKeys(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security', 'encryption'] });
    },
  });
};

export const useLoginAttempts = (limit?: number) => {
  return useQuery({
    queryKey: ['security', 'loginAttempts', limit],
    queryFn: () => securityApi.loginAttempts(limit),
  });
};

