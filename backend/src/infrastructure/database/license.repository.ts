import { PrismaClient } from '@prisma/client';
import { machineId } from 'node-machine-id';
import { ILicenseRepository, ILicenseService } from '@/core/interfaces/license-repository.interface';
import { LicenseRecordEntity, LicenseValidationResult } from '@/core/entities/license.entity';
import { licenseApiClient } from '@/infrastructure/api/license-api.client';
import { logger } from '@/utils/logger';
import { env } from '@/config/env';

export class PrismaLicenseRepository implements ILicenseRepository {
  constructor(private prisma: PrismaClient) {}

  async findByMachineId(machineId: string): Promise<LicenseRecordEntity | null> {
    const license = await this.prisma.licenseRecord.findUnique({
      where: { machine_id: machineId },
    });
    return license as LicenseRecordEntity | null;
  }

  async save(license: Partial<LicenseRecordEntity>): Promise<LicenseRecordEntity> {
    const saved = await this.prisma.licenseRecord.create({
      data: license as any,
    });
    return saved as LicenseRecordEntity;
  }

  async update(machineId: string, data: Partial<LicenseRecordEntity>): Promise<LicenseRecordEntity> {
    const updated = await this.prisma.licenseRecord.update({
      where: { machine_id: machineId },
      data: data as any,
    });
    return updated as LicenseRecordEntity;
  }

  async validate(machineId: string): Promise<LicenseValidationResult> {
    const license = await this.findByMachineId(machineId);

    if (!license) {
      return {
        isValid: false,
        message: 'No license found',
      };
    }

    if (!license.is_valid) {
      return {
        isValid: false,
        message: 'License is not valid',
      };
    }

    // Check expiry
    if (license.expiry_date) {
      const now = new Date();
      const expiryDate = new Date(license.expiry_date);
      const gracePeriod = env.LICENSE_GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000;

      if (now.getTime() > expiryDate.getTime() + gracePeriod) {
        return {
          isValid: false,
          planType: license.plan_type,
          expiryDate: license.expiry_date,
          message: 'License has expired',
        };
      }

      // Check if in grace period
      if (now.getTime() > expiryDate.getTime()) {
        return {
          isValid: true,
          planType: license.plan_type,
          expiryDate: license.expiry_date,
          message: `License expired but in grace period (${Math.ceil((expiryDate.getTime() + gracePeriod - now.getTime()) / (24 * 60 * 60 * 1000))} days remaining)`,
        };
      }
    }

    return {
      isValid: true,
      planType: license.plan_type,
      expiryDate: license.expiry_date || undefined,
    };
  }
}

export class LicenseService implements ILicenseService {
  constructor(private licenseRepository: ILicenseRepository) {}

  async activateLicense(machineId: string, licenseKey: string): Promise<LicenseValidationResult> {
    try {
      logger.info('Activating license', { machineId });

      // Call activation API
      const response = await licenseApiClient.activate(machineId, licenseKey);

      if (!response.success || !response.valid) {
        return {
          isValid: false,
          message: response.message || 'Activation failed',
        };
      }

      // Save license to database
      const expiryDate = response.expiryDate ? new Date(response.expiryDate) : null;

      const existing = await this.licenseRepository.findByMachineId(machineId);

      if (existing) {
        await this.licenseRepository.update(machineId, {
          activation_key: licenseKey,
          plan_type: response.planType as any,
          expiry_date: expiryDate,
          is_valid: true,
          last_check_date: new Date(),
        });
      } else {
        await this.licenseRepository.save({
          machine_id: machineId,
          activation_key: licenseKey,
          plan_type: response.planType as any,
          expiry_date: expiryDate,
          is_valid: true,
          last_check_date: new Date(),
        });
      }

      logger.info('License activated successfully', {
        machineId,
        planType: response.planType,
      });

      return {
        isValid: true,
        planType: response.planType,
        expiryDate: expiryDate || undefined,
        message: 'License activated successfully',
      };
    } catch (error: any) {
      logger.error('License activation error', { error: error.message });
      return {
        isValid: false,
        message: error.message || 'Activation failed',
      };
    }
  }

  async validateLicense(machineId: string): Promise<LicenseValidationResult> {
    return await this.licenseRepository.validate(machineId);
  }

  async checkLicenseStatus(): Promise<LicenseValidationResult> {
    const machineIdValue = await this.getMachineId();
    const license = await this.licenseRepository.findByMachineId(machineIdValue);

    if (!license) {
      return {
        isValid: false,
        message: 'No license found. Please activate your license.',
      };
    }

    // Check if we should verify online
    const lastCheck = license.last_check_date ? new Date(license.last_check_date) : null;
    const now = new Date();
    const daysSinceLastCheck = lastCheck
      ? (now.getTime() - lastCheck.getTime()) / (24 * 60 * 60 * 1000)
      : 999;

    // Verify online every 7 days
    if (daysSinceLastCheck > 7) {
      try {
        const verifyResponse = await licenseApiClient.verify(machineIdValue, license.activation_key);

        if (verifyResponse.success && verifyResponse.valid) {
          // Update last check date
          await this.licenseRepository.update(machineIdValue, {
            last_check_date: now,
            is_valid: true,
          });
        } else {
          // Mark as invalid
          await this.licenseRepository.update(machineIdValue, {
            is_valid: false,
          });

          return {
            isValid: false,
            message: verifyResponse.message || 'License validation failed',
          };
        }
      } catch (error) {
        // Continue with local validation if online check fails
        logger.warn('Online license verification failed, using local validation');
      }
    }

    // Local validation
    return await this.licenseRepository.validate(machineIdValue);
  }

  async getMachineId(): Promise<string> {
    return await machineId();
  }
}


