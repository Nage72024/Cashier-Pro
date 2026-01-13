import { invoke } from '../ipcClient';

export type LicensePlan = 'TRIAL' | 'DAILY' | 'YEARLY' | 'THREE_YEARS' | 'LIFETIME';

export interface LicenseStatus {
  planType: LicensePlan;
  expiryDate: string;
  isExpired: boolean;
  machineId: string;
  activationDate?: string;
  lastCheckDate?: string;
  isActivated?: boolean;
  trialDaysLeft?: number;
  trialStatus?: 'ACTIVE' | 'EXPIRED' | 'ACTIVATED';
}

export interface TrialStatus {
  isActivated: boolean;
  trialDaysLeft: number;
  trialStatus: 'ACTIVE' | 'EXPIRED' | 'ACTIVATED';
  firstRun: string;
  deviceHash: string;
}

export interface ActivationKeyRecord {
  id: string;
  machineId: string;
  planType: LicensePlan;
  expiryDate: string;
  activationKey: string;
  createdAt: string;
  notes?: string;
  isUsed?: boolean;
  usedAt?: string;
}

export interface GenerateKeyPayload {
  machineId: string;
  planType: LicensePlan;
  expiryDate: string;
  notes?: string;
}

export interface GenerateKeyResponse {
  activationKey: string;
  record: ActivationKeyRecord;
}

export const licensingApi = {
  status: () => invoke<LicenseStatus | null>('licensing:status'),
  activate: (activationKey: string) => invoke<LicenseStatus>('licensing:activate', { activationKey }),
  assert: () => invoke<boolean>('licensing:assert'),
  changeKey: (activationKey: string) => invoke<LicenseStatus>('licensing:changeKey', { activationKey }),
  reactivate: (activationKey: string) => invoke<LicenseStatus>('licensing:reactivate', { activationKey }),
  trialStatus: () => invoke<TrialStatus>('licensing:trial-status'),
  generateKey: (payload: GenerateKeyPayload) =>
    invoke<GenerateKeyResponse>('licensing:generate-key', payload),
  getAllKeys: () => invoke<ActivationKeyRecord[]>('licensing:get-all-keys'),
  searchKeys: (query: string) => invoke<ActivationKeyRecord[]>('licensing:search-keys', { query }),
};

