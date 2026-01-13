import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { shiftsApi } from '@/lib/ipcApi';
import { useShiftStore } from '@/store/shiftStore';

export const useShiftStatus = () => {
  const setCurrentShift = useShiftStore((state) => state.setCurrentShift);

  const query = useQuery({
    queryKey: ['shifts', 'status'],
    queryFn: () => shiftsApi.status(),
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  useEffect(() => {
    setCurrentShift(query.data ?? null);
  }, [query.data, setCurrentShift]);

  return query;
};

export const useStartShift = () => {
  const queryClient = useQueryClient();
  const setCurrentShift = useShiftStore((state) => state.setCurrentShift);

  return useMutation({
    mutationFn: shiftsApi.start,
    onSuccess: (data) => {
      setCurrentShift(data);
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
  });
};

export const useEndShift = () => {
  const queryClient = useQueryClient();
  const clearShift = useShiftStore((state) => state.clearShift);

  return useMutation({
    mutationFn: shiftsApi.end,
    onSuccess: () => {
      clearShift();
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
  });
};

export const useShiftCashIn = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: shiftsApi.cashIn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts', 'status'] });
    },
  });
};

export const useShiftCashOut = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: shiftsApi.cashOut,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts', 'status'] });
    },
  });
};

export const useShiftReport = (shiftId: string) => {
  return useQuery({
    queryKey: ['shifts', 'report', shiftId],
    queryFn: () => shiftsApi.report(shiftId),
    enabled: !!shiftId,
  });
};

export const useShiftsList = (filters?: { page?: number; limit?: number; status?: string }) => {
  return useQuery({
    queryKey: ['shifts', 'list', filters],
    queryFn: async () => {
      try {
        const result = await shiftsApi.list(filters);
        // Ensure we always return a valid structure
        if (!result) {
          return {
            shifts: [],
            pagination: {
              page: filters?.page || 1,
              limit: filters?.limit || 20,
              total: 0,
              totalPages: 0,
            },
          };
        }
        return result;
      } catch (error) {
        console.error('Error fetching shifts list:', error);
        throw error;
      }
    },
    retry: 1,
  });
};

