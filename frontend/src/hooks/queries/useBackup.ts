import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { backupApi, type BackupRecord, type BackupScheduleSettings } from '@/lib/ipcApi/backup';

export const useBackupList = () => {
  return useQuery({
    queryKey: ['backups', 'list'],
    queryFn: () => backupApi.list(),
  });
};

export const useCreateBackup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { actorId: string; description?: string | null; type?: 'Manual' | 'Automatic' }) =>
      backupApi.start(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
    },
  });
};

export const useDeleteBackup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { backupId: string; actorId: string }) => backupApi.delete(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
    },
  });
};

export const useDownloadBackup = () => {
  return useMutation({
    mutationFn: (backupId: string) => backupApi.download(backupId),
  });
};

export const useRestoreBackup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { backupId: string; actorId: string; password?: string }) =>
      backupApi.restore(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      // Invalidate all queries to refresh data after restore
      queryClient.invalidateQueries();
    },
  });
};

export const useBackupScheduleSettings = () => {
  return useQuery({
    queryKey: ['backups', 'schedule'],
    queryFn: () => backupApi.getSchedule(),
  });
};

export const useUpdateBackupSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { settings: BackupScheduleSettings; actorId: string }) =>
      backupApi.updateSchedule(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups', 'schedule'] });
    },
  });
};

export const useUploadBackup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { actorId: string; filePath?: string; description?: string | null }) =>
      backupApi.upload(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
    },
  });
};

