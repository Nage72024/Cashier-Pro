import { inventoryService, StockAdjustmentPayload, ListStockParams, ListMovementsParams } from '@/application/services/inventory.service';
import { checkLicenseExpiration } from '@/common/license-check';

export const inventoryIpcHandlers = [
  {
    channel: 'inventory:adjust',
    handler: async (_event: any, payload: StockAdjustmentPayload) => {
      await checkLicenseExpiration();
      return inventoryService.adjustStock(payload);
    },
  },
  {
    channel: 'inventory:levels',
    handler: async (_event: any, payload: { productId: string }) => {
      return inventoryService.getStockLevels(payload.productId);
    },
  },
  {
    channel: 'inventory:movements',
    handler: async (_event: any, params?: any) => {
      return inventoryService.listMovements(params);
    },
  },
  {
    channel: 'inventory:list',
    handler: async (_event: any, params?: ListStockParams) => {
      return inventoryService.listStock(params);
    },
  },
  {
    channel: 'inventory:movements:all',
    handler: async (_event: any, params?: ListMovementsParams) => {
      return inventoryService.listAllMovements(params);
    },
  },
  {
    channel: 'inventory:low-stock',
    handler: async (_event: any, params?: any) => {
      return inventoryService.getLowStockProducts(params);
    },
  },
];

