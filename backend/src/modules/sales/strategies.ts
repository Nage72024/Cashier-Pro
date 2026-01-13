import type { StoreMode } from '@/core/types/common.types';

export type CartItem = {
  productId: string;
  variantId?: string | null;
  serialId?: string | null;
  quantity: number;
  price: number;
  discount?: number; // خصم على المنتج (مبلغ ثابت)
  modifiers?: Array<{ name: string; additionalPrice: number }>;
  allowPriceOverride?: boolean;
  metadata?: Record<string, unknown>;
};

export interface CartStrategy {
  validate(items: CartItem[]): Promise<void>;
}

class BaseStrategy implements CartStrategy {
  protected ensureQuantity(items: CartItem[]) {
    items.forEach((item) => {
      if (item.quantity <= 0) {
        throw new Error('Item quantity must be greater than zero');
      }
    });
  }

  async validate(items: CartItem[]): Promise<void> {
    this.ensureQuantity(items);
  }
}

export class RetailCartStrategy extends BaseStrategy {}

export class FashionCartStrategy extends BaseStrategy {
  override async validate(items: CartItem[]) {
    this.ensureQuantity(items);
    items.forEach((item) => {
      if (!item.variantId) {
        throw new Error('Variant is required for fashion products');
      }
    });
  }
}

export class TechCartStrategy extends BaseStrategy {
  override async validate(items: CartItem[]) {
    this.ensureQuantity(items);
    items.forEach((item) => {
      if (!item.serialId) {
        throw new Error('Serial number is required for serialized items');
      }
    });
  }
}

export class RestaurantCartStrategy extends BaseStrategy {
  override async validate(items: CartItem[]) {
    this.ensureQuantity(items);
    items.forEach((item) => {
      if (item.modifiers && item.modifiers.length > 5) {
        throw new Error('Too many modifiers on a single item');
      }
    });
  }
}

export const strategyFactory = (storeMode: StoreMode): CartStrategy => {
  switch (storeMode) {
    case 'Fashion':
      return new FashionCartStrategy();
    case 'Tech':
      return new TechCartStrategy();
    case 'Restaurant':
      return new RestaurantCartStrategy();
    default:
      return new RetailCartStrategy();
  }
};

