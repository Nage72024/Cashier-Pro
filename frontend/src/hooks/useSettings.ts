import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '@/lib/ipcApi';

export const useStoreSettings = () => {
  return useQuery({
    queryKey: ['settings', 'store'],
    queryFn: () => settingsApi.storeGet(),
  });
};

export const useUpdateStoreSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.storeUpdate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings', 'store'] }),
  });
};

export const usePrintSettings = () => {
  return useQuery({
    queryKey: ['settings', 'print'],
    queryFn: () => settingsApi.printGet(),
  });
};

export const useUpdatePrintSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.printUpdate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings', 'print'] }),
  });
};

export const useDocumentSequence = (key: string) => {
  return useQuery({
    queryKey: ['settings', 'sequence', key],
    queryFn: () => settingsApi.sequenceGet(key),
    enabled: !!key,
  });
};

export const useUpdateDocumentSequence = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.sequenceUpdate,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'sequence', variables.key] });
    },
  });
};

