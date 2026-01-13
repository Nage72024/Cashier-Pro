import { registerIpcHandler } from '../ipc-handler';
import { settingsService, UpdateStoreSettingsPayload, UpdatePrintSettingsPayload } from '@/application/services/settings.service';
import { checkLicenseExpiration } from '@/common/license-check';

export const settingsIpcHandlers = [
  {
    channel: 'settings:store:get',
    handler: async () => {
      return settingsService.getStoreSettings();
    },
  },
  {
    channel: 'settings:store:update',
    handler: async (_event: any, payload: UpdateStoreSettingsPayload) => {
      await checkLicenseExpiration();
      return settingsService.updateStoreSettings(payload);
    },
  },
  {
    channel: 'settings:print:get',
    handler: async () => {
      return settingsService.getPrintSettings();
    },
  },
  {
    channel: 'settings:print:update',
    handler: async (_event: any, payload: UpdatePrintSettingsPayload) => {
      await checkLicenseExpiration();
      return settingsService.updatePrintSettings(payload);
    },
  },
];

export function registerSettingsHandlers() {
  settingsIpcHandlers.forEach(({ channel, handler }) => {
    registerIpcHandler(channel, handler);
  });
}

