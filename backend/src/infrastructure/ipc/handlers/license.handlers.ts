import { getPrismaClient } from '@/config/prisma';
import { PrismaLicenseRepository, LicenseService } from '@/infrastructure/database/license.repository';

const prisma = getPrismaClient();
const licenseRepository = new PrismaLicenseRepository(prisma);
const licenseService = new LicenseService(licenseRepository);

export const licenseIpcHandlers = [
  {
    channel: 'license:status',
    handler: async () => {
      return await licenseService.checkLicenseStatus();
    },
  },
  {
    channel: 'license:activate',
    handler: async (_event: any, { licenseKey }: { licenseKey: string }) => {
      const machineId = await licenseService.getMachineId();
      return await licenseService.activateLicense(machineId, licenseKey);
    },
  },
  {
    channel: 'license:get-machine-id',
    handler: async () => {
      const machineId = await licenseService.getMachineId();
      return { machineId };
    },
  },
  {
    channel: 'license:validate',
    handler: async () => {
      const machineId = await licenseService.getMachineId();
      return await licenseService.validateLicense(machineId);
    },
  },
];


