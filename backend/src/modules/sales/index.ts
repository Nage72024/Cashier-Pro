import type { IpcMainInvokeEvent } from 'electron';
import {
  salesService,
  type CreateInvoicePayload,
  type DeleteHeldOrderPayload,
  type HoldOrderPayload,
  type RefundPayload,
  type ResumeHeldOrderPayload,
} from './sales.service';
import { checkLicenseExpiration } from '@/common/license-check';

type IpcHandler = {
  channel: string;
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<any>;
};

export const buildSalesHandlers = (): IpcHandler[] => [
  {
    channel: 'sales:create-invoice',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return salesService.createInvoice(payload as CreateInvoicePayload);
    },
  },
  {
    channel: 'sales:hold',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return salesService.holdOrder(payload as HoldOrderPayload);
    },
  },
  {
    channel: 'sales:held:list',
    handler: async () => salesService.listHeldOrders(),
  },
  {
    channel: 'sales:held:resume',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return salesService.resumeHeldOrder(payload as ResumeHeldOrderPayload);
    },
  },
  {
    channel: 'sales:held:delete',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return salesService.deleteHeldOrder(payload as DeleteHeldOrderPayload);
    },
  },
  {
    channel: 'sales:refund',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return salesService.createRefund(payload as RefundPayload);
    },
  },
  {
    channel: 'sales:list',
    handler: async (_event, payload) => salesService.listInvoices(payload as any),
  },
  {
    channel: 'sales:get',
    handler: async (_event, payload) =>
      salesService.getInvoice((payload as { invoiceId: string }).invoiceId),
  },
  {
    channel: 'sales:void',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return salesService.voidInvoice(payload as { invoiceId: string; actorId: string; reason?: string | null });
    },
  },
];

