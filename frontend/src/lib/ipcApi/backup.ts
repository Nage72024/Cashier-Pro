import { invoke } from '../ipcClient';

export interface BackupRecord {
  id: string;
  filename: string;
  path: string;
  size: number;
  createdAt: Date;
  type: 'Manual' | 'Automatic';
  createdBy: string | null;
  createdByName: string | null;
  status: 'Successful' | 'Corrupted';
  description: string | null;
}

export interface BackupScheduleSettings {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
  time: string; // HH:mm format
  retentionCount: number;
}

export const backupApi = {
  start: (payload: { actorId: string; description?: string | null; type?: 'Manual' | 'Automatic' }) =>
    invoke<BackupRecord>('backup:start', payload),
  list: () => invoke<BackupRecord[]>('backup:list'),
  download: (backupId: string) => invoke<{ success: boolean; filePath: string }>('backup:download', backupId),
  delete: (payload: { backupId: string; actorId: string }) => invoke<void>('backup:delete', payload),
  restore: (payload: { backupId: string; actorId: string; password?: string }) =>
    invoke<void>('backup:restore', payload),
  getSchedule: () => invoke<BackupScheduleSettings>('backup:schedule:get'),
  updateSchedule: (payload: { settings: BackupScheduleSettings; actorId: string }) =>
    invoke<BackupScheduleSettings>('backup:schedule:update', payload),
  upload: (payload: { actorId: string; filePath?: string; description?: string | null }) =>
    invoke<BackupRecord>('backup:upload', payload),
};

