import {
  purchasesService,
  type CreatePurchasePayload,
  type PurchaseListFilter,
  type PurchasePaymentPayload,
} from './purchases.service';
import { checkLicenseExpiration } from '@/common/license-check';

export const buildPurchaseHandlers = () => [
  {
    channel: 'purchases:list',
    handler: async (_event: any, payload?: any) =>
      purchasesService.listPurchases(payload as PurchaseListFilter | undefined),
  },
  {
    channel: 'purchases:get',
    handler: async (_event: any, payload: any) =>
      purchasesService.getPurchase((payload as { purchaseId: string }).purchaseId),
  },
  {
    channel: 'purchases:create',
    handler: async (_event: any, payload: any) => {
      await checkLicenseExpiration();
      return purchasesService.createPurchase(payload as CreatePurchasePayload);
    },
  },
  {
    channel: 'purchases:pay',
    handler: async (_event: any, payload: any) => {
      await checkLicenseExpiration();
      return purchasesService.recordPayment(payload as PurchasePaymentPayload);
    },
  },
];

