import { invoke } from '../ipcClient';

export interface StockCountSession {
  id: string;
  reference: string;
  status: string;
  locationId?: string | null;
  countedBy?: string | null;
  notes?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  items: StockCountItem[];
}

export interface StockCountItem {
  id: string;
  productId: string;
  variantId?: string | null;
  expectedQty: number;
  countedQty: number;
  difference: number;
}

export const stockApi = {
  countList: (filter?: {
    status?: string | null;
    locationId?: string | null;
    from?: string | null;
    to?: string | null;
  }) => invoke<StockCountSession[]>('stockcount:list', filter),
  countStart: (payload: {
    locationId?: string | null;
    countedBy: string;
    notes?: string | null;
  }) => invoke<StockCountSession>('stockcount:start', payload),
  countRecord: (payload: {
    sessionId: string;
    productId: string;
    variantId?: string | null;
    expectedQty: number;
    countedQty: number;
  }) => invoke<StockCountItem>('stockcount:record', payload),
  countComplete: (payload: {
    sessionId: string;
    actorId: string;
  }) => invoke<StockCountSession[]>('stockcount:complete', payload),
  countLock: (payload: {
    sessionId: string;
    actorId: string;
  }) => invoke<StockCountSession>('stockcount:lock', payload),
  countUnlock: (payload: {
    sessionId: string;
    actorId: string;
  }) => invoke<StockCountSession>('stockcount:unlock', payload),
};

