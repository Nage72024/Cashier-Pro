import type { IpcMainInvokeEvent } from 'electron';
import { cashService, type CashDrawerPayload } from './cash.service';
import { checkLicenseExpiration } from '@/common/license-check';

type IpcHandler = {
  channel: string;
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<any>;
};

export const buildCashHandlers = (): IpcHandler[] => [
  {
    channel: 'cash:open-drawer',
    handler: async (_event, payload) => cashService.openDrawer(),
  },
  {
    channel: 'cash:cash-in',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return cashService.cashIn(payload as CashDrawerPayload);
    },
  },
  {
    channel: 'cash:cash-out',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return cashService.cashOut(payload as CashDrawerPayload);
    },
  },
];

