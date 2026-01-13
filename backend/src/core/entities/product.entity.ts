import { Decimal, ProductType, ProductStatus } from '../types/common.types';

export interface ProductEntity {
  id: string;
  name: string;
  description?: string | null;
  sku?: string | null;
  barcode?: string | null;
  status: ProductStatus;
  cost_price: Decimal;
  sell_price: Decimal;
  discount_price: Decimal;
  unit_of_measure?: string | null;
  minimum_quantity: number;
  type: ProductType;
  category_id?: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface CategoryEntity {
  id: string;
  name: string;
  description?: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface ProductVariantEntity {
  id: string;
  product_id: string;
  size?: string | null;
  color?: string | null;
  sku?: string | null;
  barcode?: string | null;
  price_adjustment: Decimal;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface StockLevelEntity {
  id: string;
  product_id: string;
  variant_id?: string | null;
  quantity: number;
  min_reorder_level: number;
  created_at: Date;
  updated_at: Date;
}

export interface StockMovementEntity {
  id: string;
  product_id: string;
  variant_id?: string | null;
  quantity: number;
  type: 'IN' | 'OUT' | 'ADJUSTMENT' | 'TRANSFER';
  ref_id?: string | null;
  notes?: string | null;
  created_at: Date;
}


