import { getPrismaClient } from '@/config/prisma';
import { machineIdSync } from 'node-machine-id';
import { AppError } from '@/common/app-error';
import { logger } from '@/utils/logger';
import os from 'node:os';

const prisma = getPrismaClient();
const TRIAL_DAYS = 10;
const DEFAULT_STORE_ID = 'default';

// Simple hash function (same as in licensing.handlers.ts)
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

/**
 * Checks if the license or trial period has expired.
 * Throws AppError if expired, otherwise returns void.
 */
export async function checkLicenseExpiration(): Promise<void> {
  const fingerprint = getFingerprint();
  const record = await prisma.licenseRecord.findFirst();

  if (record) {
    // Check if license is invalid first
    if (!record.is_valid) {
      logger.warn('License check failed: License is invalid', { machineId: fingerprint });
      throw new AppError('الترخيص غير صالح. يرجى تفعيل ترخيص جديد', {
        code: 'LICENSE_INVALID',
        statusCode: 403,
      });
    }

    // Check activated license expiry
    // For LIFETIME plans, expiry_date might be null or far in the future - that's OK
    if (record.expiry_date) {
      const expiryDate = new Date(record.expiry_date);
      const now = new Date();
      
      // Compare timestamps to ensure accurate comparison
      if (expiryDate.getTime() < now.getTime()) {
        logger.warn('License check failed: License expired', {
          machineId: fingerprint,
          planType: record.plan_type,
          expiryDate: expiryDate.toISOString(),
          now: now.toISOString(),
        });
        throw new AppError('انتهت صلاحية الترخيص. يرجى تفعيل ترخيص جديد', {
          code: 'LICENSE_EXPIRED',
          statusCode: 403,
        });
      }
    } else if (record.plan_type !== 'LIFETIME') {
      // If expiry_date is null and it's not LIFETIME, treat as expired
      logger.warn('License check failed: No expiry date for non-lifetime plan', {
        machineId: fingerprint,
        planType: record.plan_type,
      });
      throw new AppError('الترخيص غير صالح. يرجى تفعيل ترخيص جديد', {
        code: 'LICENSE_INVALID',
        statusCode: 403,
      });
    }
    
    return; // License is valid
  }

  // Check trial expiration
  const storeSettings = await prisma.storeSettings.findUnique({
    where: { id: DEFAULT_STORE_ID },
  });

  if (storeSettings?.config_json) {
    try {
      const config = JSON.parse(storeSettings.config_json);
      if (config.license_first_run) {
        const firstRun = new Date(config.license_first_run);
        const now = new Date();
        const daysDiff = Math.floor((now.getTime() - firstRun.getTime()) / (1000 * 60 * 60 * 24));

        if (daysDiff >= TRIAL_DAYS) {
          logger.warn('License check failed: Trial expired', {
            machineId: fingerprint,
            daysDiff,
            firstRun: config.license_first_run,
          });
          throw new AppError('انتهت الفترة التجريبية. يرجى تفعيل ترخيص', {
            code: 'TRIAL_EXPIRED',
            statusCode: 403,
          });
        }
      }
    } catch (e) {
      // Invalid JSON, allow (first run or corrupted config)
    }
  }
}

