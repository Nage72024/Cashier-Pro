import { LicenseRecordEntity, LicenseValidationResult } from '../entities/license.entity';

export interface ILicenseRepository {
  findByMachineId(machineId: string): Promise<LicenseRecordEntity | null>;
  save(license: Partial<LicenseRecordEntity>): Promise<LicenseRecordEntity>;
  update(machineId: string, data: Partial<LicenseRecordEntity>): Promise<LicenseRecordEntity>;
  validate(machineId: string): Promise<LicenseValidationResult>;
}

export interface ILicenseService {
  activateLicense(machineId: string, activationKey: string): Promise<LicenseValidationResult>;
  validateLicense(machineId: string): Promise<LicenseValidationResult>;
  checkLicenseStatus(): Promise<LicenseValidationResult>;
  getMachineId(): Promise<string>;
}


