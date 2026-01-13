// IPC API Client for License operations
import { invoke } from '@/lib/ipcClient';

export interface LicenseStatus {
  isValid?: boolean;
  planType?: 'TRIAL' | 'DAILY' | 'YEARLY' | 'THREE_YEARS' | 'LIFETIME';
  expiryDate?: string;
  isExpired?: boolean;
  machineId?: string;
  activationDate?: string;
  isActivated?: boolean;
  trialDaysLeft?: number;
  trialStatus?: 'ACTIVE' | 'EXPIRED' | 'ACTIVATED';
  message?: string;
}

interface MachineIdResponse {
  machineId: string;
}

export const licenseApi = {
  getStatus: async (): Promise<LicenseStatus> => {
    return await invoke<LicenseStatus>('licensing:status');
  },

  activate: async (licenseKey: string): Promise<LicenseStatus> => {
    return await invoke<LicenseStatus>('licensing:activate', { activationKey: licenseKey });
  },

  getMachineId: async (): Promise<MachineIdResponse> => {
    return await invoke<MachineIdResponse>('licensing:get-machine-id');
  },

  validate: async (): Promise<LicenseStatus> => {
    return await invoke<LicenseStatus>('licensing:assert');
  },
};

