import { useQuery } from '@tanstack/react-query';
import { licensingApi } from '@/lib/ipcApi/licensing';

export const useTrialStatus = () => {
  return useQuery({
    queryKey: ['trial-status'],
    queryFn: () => licensingApi.trialStatus(),
    refetchInterval: 60000, // Refetch every minute
    retry: 1,
  });
};

