import { getPrismaClient } from '@/config/prisma';
import { AppError } from '@/common/app-error';
import { randomBytes } from 'node:crypto';

const prisma = getPrismaClient();

export interface SecuritySettings {
  id: string;
  loginProtection: boolean;
  sessionTimeout: number;
  forceLogoutEnabled: boolean;
  twoFactorEnabled: boolean;
  posPinEnabled: boolean;
  posAutoLock: number;
  posForcePinReopen: boolean;
  databaseEncryption: boolean;
  criticalFilesProtection: boolean;
  updatedAt: string;
}

export interface PinSettings {
  enabled: boolean;
  autoLock: number;
  forcePinReopen: boolean;
}

export interface SessionSettings {
  timeout: number;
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

export type UpdateSecuritySettingsPayload = {
  loginProtection?: boolean;
  sessionTimeout?: number;
  forceLogoutEnabled?: boolean;
  twoFactorEnabled?: boolean;
  posPinEnabled?: boolean;
  posAutoLock?: number;
  posForcePinReopen?: boolean;
  databaseEncryption?: boolean;
  criticalFilesProtection?: boolean;
};

export class SecurityService {
  async getSecuritySettings(): Promise<SecuritySettings> {
    let settings = await prisma.securitySettings.findFirst();

    if (!settings) {
      settings = await prisma.securitySettings.create({
        data: {
          login_protection: false,
          session_timeout: 30,
          force_logout_enabled: false,
          two_factor_enabled: false,
          pos_pin_enabled: false,
          pos_auto_lock: 5,
          pos_force_pin_reopen: false,
          database_encryption: true,
          critical_files_protection: true,
        },
      });
    }

    return {
      id: settings.id,
      loginProtection: settings.login_protection,
      sessionTimeout: settings.session_timeout,
      forceLogoutEnabled: settings.force_logout_enabled,
      twoFactorEnabled: settings.two_factor_enabled,
      posPinEnabled: settings.pos_pin_enabled,
      posAutoLock: settings.pos_auto_lock,
      posForcePinReopen: settings.pos_force_pin_reopen,
      databaseEncryption: settings.database_encryption,
      criticalFilesProtection: settings.critical_files_protection,
      updatedAt: settings.updated_at.toISOString(),
    };
  }

  async updateSecuritySettings(
    payload: UpdateSecuritySettingsPayload,
  ): Promise<SecuritySettings> {
    const existing = await prisma.securitySettings.findFirst();

    const updateData: any = {};

    if (payload.loginProtection !== undefined) {
      updateData.login_protection = payload.loginProtection;
    }
    if (payload.sessionTimeout !== undefined) {
      updateData.session_timeout = payload.sessionTimeout;
    }
    if (payload.forceLogoutEnabled !== undefined) {
      updateData.force_logout_enabled = payload.forceLogoutEnabled;
    }
    if (payload.twoFactorEnabled !== undefined) {
      updateData.two_factor_enabled = payload.twoFactorEnabled;
    }
    if (payload.posPinEnabled !== undefined) {
      updateData.pos_pin_enabled = payload.posPinEnabled;
    }
    if (payload.posAutoLock !== undefined) {
      updateData.pos_auto_lock = payload.posAutoLock;
    }
    if (payload.posForcePinReopen !== undefined) {
      updateData.pos_force_pin_reopen = payload.posForcePinReopen;
    }
    if (payload.databaseEncryption !== undefined) {
      updateData.database_encryption = payload.databaseEncryption;
    }
    if (payload.criticalFilesProtection !== undefined) {
      updateData.critical_files_protection = payload.criticalFilesProtection;
    }

    let settings;
    if (existing) {
      settings = await prisma.securitySettings.update({
        where: { id: existing.id },
        data: updateData,
      });
    } else {
      settings = await prisma.securitySettings.create({
        data: {
          login_protection: payload.loginProtection ?? false,
          session_timeout: payload.sessionTimeout ?? 30,
          force_logout_enabled: payload.forceLogoutEnabled ?? false,
          two_factor_enabled: payload.twoFactorEnabled ?? false,
          pos_pin_enabled: payload.posPinEnabled ?? false,
          pos_auto_lock: payload.posAutoLock ?? 5,
          pos_force_pin_reopen: payload.posForcePinReopen ?? false,
          database_encryption: payload.databaseEncryption ?? true,
          critical_files_protection: payload.criticalFilesProtection ?? true,
        },
      });
    }

    return {
      id: settings.id,
      loginProtection: settings.login_protection,
      sessionTimeout: settings.session_timeout,
      forceLogoutEnabled: settings.force_logout_enabled,
      twoFactorEnabled: settings.two_factor_enabled,
      posPinEnabled: settings.pos_pin_enabled,
      posAutoLock: settings.pos_auto_lock,
      posForcePinReopen: settings.pos_force_pin_reopen,
      databaseEncryption: settings.database_encryption,
      criticalFilesProtection: settings.critical_files_protection,
      updatedAt: settings.updated_at.toISOString(),
    };
  }

  async getPinSettings(): Promise<PinSettings> {
    const settings = await this.getSecuritySettings();
    return {
      enabled: settings.posPinEnabled,
      autoLock: settings.posAutoLock,
      forcePinReopen: settings.posForcePinReopen,
    };
  }

  async getSessionSettings(): Promise<SessionSettings> {
    const settings = await this.getSecuritySettings();
    return {
      timeout: settings.sessionTimeout,
      forceLogout: settings.forceLogoutEnabled,
    };
  }

  async getEncryptionStatus(): Promise<EncryptionStatus> {
    const settings = await this.getSecuritySettings();
    // In a real implementation, you would store lastRegeneration in a secure store
    return {
      databaseEncryption: settings.databaseEncryption,
      criticalFilesProtection: settings.criticalFilesProtection,
    };
  }

  async regenerateKeys(): Promise<{ success: boolean }> {
    // Generate new encryption keys
    const newKey = randomBytes(32).toString('hex');
    // In a real implementation, you would store this securely and re-encrypt data
    // This is a simplified version
    return { success: true };
  }

  async getLoginAttempts(limit: number = 50): Promise<LoginAttempt[]> {
    const logs = await prisma.auditLog.findMany({
      where: {
        module: 'AUTH',
        action: {
          in: ['LOGIN_SUCCESS', 'LOGIN_FAILED'],
        },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
      take: limit,
    });

    return logs.map((log) => {
      const metadata = log.metadata ? JSON.parse(log.metadata as string) : {};
      const status = log.action === 'LOGIN_SUCCESS' ? 'SUCCESS' : 'FAILED';

      const username = log.user?.username ?? metadata.username;
      const device = metadata.device;
      const reason = status === 'FAILED' ? metadata.reason ?? 'فشل تسجيل الدخول' : undefined;

      return {
        id: log.id,
        ...(log.user_id && { userId: log.user_id }),
        ...(username && { username }),
        ...(device && { device }),
        status,
        ...(reason && { reason }),
        createdAt: log.created_at.toISOString(),
      };
    });
  }
}

export const securityService = new SecurityService();

