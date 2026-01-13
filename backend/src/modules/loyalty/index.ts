import type { IpcMainInvokeEvent } from 'electron';
import { loyaltyService, type AddPointsPayload, type RedeemPointsPayload, type GetBalancePayload } from './loyalty.service';
import { checkLicenseExpiration } from '@/common/license-check';

type IpcHandler = {
  channel: string;
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<any>;
};

export const buildLoyaltyHandlers = (): IpcHandler[] => [
  {
    channel: 'loyalty:add-points',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return loyaltyService.addPoints(payload as AddPointsPayload);
    },
  },
  {
    channel: 'loyalty:redeem-points',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return loyaltyService.redeemPoints(payload as RedeemPointsPayload);
    },
  },
  {
    channel: 'loyalty:get-balance',
    handler: async (_event, payload) => loyaltyService.getBalance(payload as GetBalancePayload),
  },
];

