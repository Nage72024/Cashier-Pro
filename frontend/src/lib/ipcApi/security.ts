import { invoke } from '../ipcClient';

export interface SecuritySettings {
  id: string;
  loginProtection: boolean;
  sessionTimeout: number; // minutes
  forceLogoutEnabled: boolean;
  twoFactorEnabled: boolean;
  posPinEnabled: boolean;
  posAutoLock: number; // minutes
  posForcePinReopen: boolean;
  databaseEncryption: boolean;
  criticalFilesProtection: boolean;
  updatedAt: string;
}

export interface PinSettings {
  enabled: boolean;
  autoLock: number; // minutes
  forcePinReopen: boolean;
}

export interface SessionSettings {
  timeout: number; // minutes
  forceLogout: boolean;
}

export interface EncryptionStatus {
  databaseEncryption: boolean;
  criticalFilesProtection: boolean;
  lastKeyRegeneration?: string;
}

export interface LoginAttempt {
  id: string;
  userId?: string;
  username?: string;
  device?: string;
  status: 'SUCCESS' | 'FAILED';
  reason?: string;
  createdAt: string;
}

export interface UpdateSecuritySettingsPayload {
  loginProtection?: boolean;
  sessionTimeout?: number;
  forceLogoutEnabled?: boolean;
  twoFactorEnabled?: boolean;
  posPinEnabled?: boolean;
  posAutoLock?: number;
  posForcePinReopen?: boolean;
  databaseEncryption?: boolean;
  criticalFilesProtection?: boolean;
}

export const securityApi = {
  getSettings: () => invoke<SecuritySettings>('security:getSettings'),
  updateSettings: (payload: UpdateSecuritySettingsPayload) =>
    invoke<SecuritySettings>('security:updateSettings', payload),
  getPinSettings: () => invoke<PinSettings>('security:getPinSettings'),
  getSessionSettings: () => invoke<SessionSettings>('security:getSessionSettings'),
  getEncryptionStatus: () => invoke<EncryptionStatus>('security:getEncryptionStatus'),
  regenerateKeys: () => invoke<{ success: boolean }>('security:regenerateKeys'),
  loginAttempts: (limit?: number) => invoke<LoginAttempt[]>('security:loginAttempts', { limit }),
};

