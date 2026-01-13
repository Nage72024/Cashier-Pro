import { getPrismaClient } from '@/config/prisma';
import { machineIdSync } from 'node-machine-id';
import { AppError } from '@/common/app-error';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import type { IpcChannel } from '../ipc-handler';

const prisma = getPrismaClient();
const TRIAL_DAYS = 10;
const DEFAULT_STORE_ID = 'default';

// Simple hash function (you may want to use a proper crypto library)
const hashString = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
};

const getFingerprint = (): string => {
  const rawMachineId = machineIdSync();
  const fingerprintSource = `${rawMachineId}-${os.hostname()}`;
  return hashString(fingerprintSource);
};

// Simple encryption/decryption (you should use proper crypto in production)
const decryptPayload = (encrypted: string): string => {
  // This is a placeholder - in production use proper decryption
  try {
    return Buffer.from(encrypted, 'base64').toString('utf-8');
  } catch {
    throw new Error('Invalid activation key');
  }
};

const encryptPayload = (payload: string): string => {
  return Buffer.from(payload).toString('base64');
};

// Activation file management
const storageDir = path.join(process.cwd(), 'storage');
const activationFile = path.join(storageDir, 'activation.json');

const getActivationFile = () => {
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }
  if (fs.existsSync(activationFile)) {
    return JSON.parse(fs.readFileSync(activationFile, 'utf-8'));
  }
  return null;
};

const setActivationFile = (data: any) => {
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }
  fs.writeFileSync(activationFile, JSON.stringify(data, null, 2));
};

// Activation keys store
const activationKeysFile = path.join(storageDir, 'activation-keys.json');

const getActivationKeys = () => {
  if (fs.existsSync(activationKeysFile)) {
    return JSON.parse(fs.readFileSync(activationKeysFile, 'utf-8'));
  }
  return [];
};

const saveActivationKeys = (keys: any[]) => {
  fs.writeFileSync(activationKeysFile, JSON.stringify(keys, null, 2));
};

const addActivationKey = (key: any) => {
  const keys = getActivationKeys();
  const newKey = {
    id: `key-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    ...key,
    createdAt: new Date().toISOString(),
  };
  keys.push(newKey);
  saveActivationKeys(keys);
  return newKey;
};

// Calculate expiry date based on plan type
const calculateExpiryDate = (planType: string, startDate?: Date): Date => {
  const start = startDate || new Date();
  const expiry = new Date(start);

  switch (planType) {
    case 'DAILY':
      expiry.setDate(expiry.getDate() + 1);
      break;
    case 'YEARLY':
      expiry.setFullYear(expiry.getFullYear() + 1);
      break;
    case 'THREE_YEARS':
      expiry.setFullYear(expiry.getFullYear() + 3);
      break;
    case 'LIFETIME':
      // Set to a far future date (100 years)
      expiry.setFullYear(expiry.getFullYear() + 100);
      break;
    case 'TRIAL':
    default:
      expiry.setDate(expiry.getDate() + TRIAL_DAYS);
      break;
  }

  return expiry;
};

export const licensingIpcHandlers: IpcChannel[] = [
  {
    channel: 'licensing:status',
    handler: async () => {
      const fingerprint = getFingerprint();
      const record = await prisma.licenseRecord.findFirst();

      if (!record) {
        // Get trial status
        const storeSettings = await prisma.storeSettings.findUnique({
          where: { id: DEFAULT_STORE_ID },
        });

        let trialDaysLeft = 0;
        let trialStatus: 'ACTIVE' | 'EXPIRED' | 'ACTIVATED' = 'ACTIVE';

        if (storeSettings?.config_json) {
          try {
            const config = JSON.parse(storeSettings.config_json);
            if (config.license_first_run) {
              const firstRun = new Date(config.license_first_run);
              const now = new Date();
              const daysDiff = Math.floor((now.getTime() - firstRun.getTime()) / (1000 * 60 * 60 * 24));
              trialDaysLeft = Math.max(0, TRIAL_DAYS - daysDiff);
              trialStatus = trialDaysLeft > 0 ? 'ACTIVE' : 'EXPIRED';
            }
          } catch (e) {
            // Invalid JSON, ignore
          }
        }

        return {
          planType: 'TRIAL' as const,
          expiryDate: '',
          isExpired: trialStatus === 'EXPIRED',
          machineId: fingerprint,
          isActivated: false,
          trialDaysLeft,
          trialStatus,
        };
      }

      const isExpired = record.expiry_date !== null && record.expiry_date < new Date();

      return {
        planType: record.plan_type as 'TRIAL' | 'DAILY' | 'YEARLY' | 'THREE_YEARS' | 'LIFETIME',
        expiryDate: record.expiry_date?.toISOString() ?? '',
        isExpired,
        machineId: record.machine_id,
        activationDate: record.created_at.toISOString(),
        ...(record.last_check_date && { lastCheckDate: record.last_check_date.toISOString() }),
        isActivated: true,
        trialStatus: 'ACTIVATED' as const,
      };
    },
  },
  {
    channel: 'licensing:activate',
    handler: async (_event: any, { activationKey }: { activationKey: string }) => {
      let decoded: any;
      try {
        decoded = JSON.parse(decryptPayload(activationKey));
      } catch (error) {
        throw new AppError('كود التفعيل غير صالح', {
          code: 'LICENSE_INVALID',
          statusCode: 422,
        });
      }

      const fingerprint = getFingerprint();
      if (decoded.machineId !== fingerprint) {
        throw new AppError('كود التفعيل لا يطابق هذا الجهاز', {
          code: 'LICENSE_MACHINE_MISMATCH',
          statusCode: 409,
        });
      }

      await prisma.licenseRecord.upsert({
        where: { machine_id: fingerprint },
        update: {
          activation_key: activationKey,
          plan_type: decoded.planType,
          expiry_date: new Date(decoded.expiryDate),
          last_check_date: new Date(),
          is_valid: true,
        },
        create: {
          machine_id: fingerprint,
          activation_key: activationKey,
          plan_type: decoded.planType,
          expiry_date: new Date(decoded.expiryDate),
          last_check_date: new Date(),
          is_valid: true,
        },
      });

      const status = await prisma.licenseRecord.findFirst();
      if (!status) {
        throw new AppError('فشل تحديث حالة الترخيص', {
          code: 'LICENSE_UPDATE_FAILED',
          statusCode: 500,
        });
      }

      return {
        planType: status.plan_type as 'TRIAL' | 'DAILY' | 'YEARLY' | 'THREE_YEARS' | 'LIFETIME',
        expiryDate: status.expiry_date?.toISOString() ?? '',
        isExpired: status.expiry_date !== null && status.expiry_date < new Date(),
        machineId: status.machine_id,
        activationDate: status.created_at.toISOString(),
        isActivated: true,
        trialStatus: 'ACTIVATED' as const,
      };
    },
  },
  {
    channel: 'licensing:get-machine-id',
    handler: async () => {
      const fingerprint = getFingerprint();
      return { machineId: fingerprint };
    },
  },
  {
    channel: 'licensing:assert',
    handler: async () => {
      const fingerprint = getFingerprint();
      const record = await prisma.licenseRecord.findUnique({
        where: { machine_id: fingerprint },
      });

      if (!record) {
        throw new AppError('البرنامج غير مفعّل', {
          code: 'LICENSE_REQUIRED',
          statusCode: 403,
        });
      }

      if (record.expiry_date && record.expiry_date < new Date()) {
        throw new AppError('انتهت صلاحية الترخيص', {
          code: 'LICENSE_EXPIRED',
          statusCode: 403,
        });
      }

      return true;
    },
  },
  {
    channel: 'licensing:changeKey',
    handler: async (_event: any, { activationKey }: { activationKey: string }) => {
      const fingerprint = getFingerprint();
      const existingRecord = await prisma.licenseRecord.findUnique({
        where: { machine_id: fingerprint },
      });

      if (!existingRecord) {
        throw new AppError('لا يوجد ترخيص مفعّل لتغييره', {
          code: 'LICENSE_NOT_FOUND',
          statusCode: 404,
        });
      }

      let decoded: any;
      try {
        decoded = JSON.parse(decryptPayload(activationKey));
      } catch (error) {
        throw new AppError('كود التفعيل غير صالح', {
          code: 'LICENSE_INVALID',
          statusCode: 422,
        });
      }

      if (decoded.machineId !== fingerprint) {
        throw new AppError('كود التفعيل لا يطابق هذا الجهاز', {
          code: 'LICENSE_MACHINE_MISMATCH',
          statusCode: 409,
        });
      }

      const updated = await prisma.licenseRecord.update({
        where: { machine_id: fingerprint },
        data: {
          activation_key: activationKey,
          plan_type: decoded.planType,
          expiry_date: new Date(decoded.expiryDate),
          last_check_date: new Date(),
        },
      });

      return {
        planType: updated.plan_type as 'TRIAL' | 'DAILY' | 'YEARLY' | 'THREE_YEARS' | 'LIFETIME',
        expiryDate: updated.expiry_date?.toISOString() ?? '',
        isExpired: updated.expiry_date !== null && updated.expiry_date < new Date(),
        machineId: updated.machine_id,
        activationDate: updated.created_at.toISOString(),
        isActivated: true,
        trialStatus: 'ACTIVATED' as const,
      };
    },
  },
  {
    channel: 'licensing:reactivate',
    handler: async (_event: any, { activationKey }: { activationKey: string }): Promise<any> => {
      // Reactivate is similar to activate
      const activateHandler = licensingIpcHandlers.find((h) => h.channel === 'licensing:activate');
      if (activateHandler) {
        return activateHandler.handler(_event, { activationKey });
      }
      throw new Error('Activate handler not found');
    },
  },
  {
    channel: 'licensing:trial-status',
    handler: async () => {
      const fingerprint = getFingerprint();
      const licenseRecord = await prisma.licenseRecord.findFirst();

      if (licenseRecord) {
        return {
          isActivated: true,
          trialDaysLeft: 0,
          trialStatus: 'ACTIVATED' as const,
          firstRun: '',
          deviceHash: fingerprint,
        };
      }

      const storeSettings = await prisma.storeSettings.findUnique({
        where: { id: DEFAULT_STORE_ID },
      });

      let config: any = {};
      if (storeSettings?.config_json) {
        try {
          config = JSON.parse(storeSettings.config_json);
        } catch (e) {
          // Invalid JSON, use empty config
        }
      }

      if (!storeSettings || !config.license_first_run) {
        // Initialize trial
        const now = new Date();
        const newConfig = {
          ...config,
          license_first_run: now.toISOString(),
          license_trial_status: 'ACTIVE',
        };

        await prisma.storeSettings.upsert({
          where: { id: DEFAULT_STORE_ID },
          update: {
            config_json: JSON.stringify(newConfig),
          },
          create: {
            id: DEFAULT_STORE_ID,
            store_name: 'My Smart Store',
            store_mode: 'Retail',
            currency: 'EGP',
            vat_rate: 0.15,
            config_json: JSON.stringify(newConfig),
          },
        });

        setActivationFile({
          first_run: now.toISOString(),
          device_hash: fingerprint,
        });

        return {
          isActivated: false,
          trialDaysLeft: TRIAL_DAYS,
          trialStatus: 'ACTIVE' as const,
          firstRun: now.toISOString(),
          deviceHash: fingerprint,
        };
      }

      const firstRun = new Date(config.license_first_run);
      const now = new Date();
      const daysDiff = Math.floor((now.getTime() - firstRun.getTime()) / (1000 * 60 * 60 * 24));
      const daysLeft = Math.max(0, TRIAL_DAYS - daysDiff);
      const trialStatus = daysLeft > 0 ? ('ACTIVE' as const) : ('EXPIRED' as const);

      return {
        isActivated: false,
        trialDaysLeft: daysLeft,
        trialStatus,
        firstRun: config.license_first_run,
        deviceHash: fingerprint,
      };
    },
  },
  // Note: generate-key handler has been moved to the external License Generator application
  // This is for security - only authorized personnel should be able to generate keys
  {
    channel: 'licensing:get-all-keys',
    handler: async () => {
      return getActivationKeys();
    },
  },
  {
    channel: 'licensing:search-keys',
    handler: async (_event: any, { query }: { query: string }) => {
      const keys = getActivationKeys();
      const lowerQuery = query.toLowerCase();
      return keys.filter(
        (key: any) =>
          key.machineId.toLowerCase().includes(lowerQuery) ||
          key.planType.toLowerCase().includes(lowerQuery) ||
          (key.notes && key.notes.toLowerCase().includes(lowerQuery)),
      );
    },
  },
];

