import { securityService } from '@/modules/security';

export const securityIpcHandlers = [
  {
    channel: 'security:getSettings',
    handler: async () => {
      return await securityService.getSecuritySettings();
    },
  },
  {
    channel: 'security:updateSettings',
    handler: async (_event: any, payload: any) => {
      return await securityService.updateSecuritySettings(payload);
    },
  },
  {
    channel: 'security:getPinSettings',
    handler: async () => {
      return await securityService.getPinSettings();
    },
  },
  {
    channel: 'security:getSessionSettings',
    handler: async () => {
      return await securityService.getSessionSettings();
    },
  },
  {
    channel: 'security:getEncryptionStatus',
    handler: async () => {
      return await securityService.getEncryptionStatus();
    },
  },
  {
    channel: 'security:regenerateKeys',
    handler: async () => {
      return await securityService.regenerateKeys();
    },
  },
  {
    channel: 'security:loginAttempts',
    handler: async (_event: any, { limit }: { limit?: number }) => {
      return await securityService.getLoginAttempts(limit);
    },
  },
];

