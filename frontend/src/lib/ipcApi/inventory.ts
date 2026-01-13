import { invoke } from '../ipcClient';

export type StockMovementType = 
  | 'SALE' 
  | 'PURCHASE' 
  | 'RETURN' 
  | 'ADJUSTMENT' 
  | 'DAMAGED' 
  | 'LOSS' 
  | 'TRANSFER' 
  | 'STOCKTAKE';

export interface StockLevel {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  minReorderLevel: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockMovement {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  type: StockMovementType;
  refId: string | null;
  createdAt: Date;
}

export type ListStockParams = {
  categoryId?: string | null;
  stockStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | null;
  search?: string | null;
  minQuantity?: number | null;
  maxQuantity?: number | null;
  page?: number;
  limit?: number;
};

export type ListMovementsParams = {
  productId?: string | null;
  variantId?: string | null;
  type?: StockMovementType | null;
  from?: string | null;
  to?: string | null;
  refId?: string | null;
  page?: number;
  limit?: number;
};

export type StockItem = {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  categoryId: string | null;
  categoryName: string | null;
  quantity: number;
  stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  minReorderLevel: number;
  cost: number;
  price: number;
};

export type StockListResponse = {
  items: StockItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type MovementItem = {
  id: string;
  productId: string;
  productName: string | null;
  productSku: string | null;
  variantId: string | null;
  variantInfo: string | null;
  quantity: number;
  type: StockMovementType;
  refId: string | null;
  createdAt: Date;
};

export type MovementsListResponse = {
  items: MovementItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export const inventoryApi = {
  adjust: (payload: {
    productId: string;
    variantId?: string | null;
    quantity: number;
    referenceId?: string | null;
    reason: StockMovementType;
  }) => invoke<{ stockLevel: StockLevel; movement: StockMovement }>('inventory:adjust', payload),
  levels: (productId: string) => invoke<StockLevel[]>('inventory:levels', { productId }),
  movements: (params?: {
    productId?: string;
    variantId?: string | null;
    type?: StockMovementType | null;
    from?: string | null;
    to?: string | null;
    refId?: string | null;
    limit?: number;
  }) => invoke<StockMovement[]>('inventory:movements', params ?? {}),
  list: (params?: ListStockParams) => invoke<StockListResponse>('inventory:list', params),
  movementsAll: (params?: ListMovementsParams) => invoke<MovementsListResponse>('inventory:movements:all', params),
  lowStock: (params?: { categoryId?: string | null; search?: string | null; page?: number; limit?: number }) =>
    invoke<StockListResponse>('inventory:low-stock', params),
};

