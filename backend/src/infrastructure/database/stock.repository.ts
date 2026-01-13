import { PrismaClient } from '@prisma/client';
import { StockLevelEntity } from '@/core/entities/product.entity';

export class PrismaStockLevelRepository {
  constructor(private prisma: PrismaClient) {}

  async findByProduct(productId: string, variantId?: string | null): Promise<StockLevelEntity | null> {
    const stockLevel = await this.prisma.stockLevel.findUnique({
      where: {
        product_variant_unique: {
          product_id: productId || '',
          variant_id: variantId || '',
        },
      },
    });
    return stockLevel as StockLevelEntity | null;
  }

  async findLowStock(threshold?: number): Promise<StockLevelEntity[]> {
    const stockLevels = await this.prisma.stockLevel.findMany({
      where: {
        OR: [
          { quantity: { lte: threshold || 0 } },
          {
            quantity: {
              lte: this.prisma.stockLevel.fields.min_reorder_level,
            },
          },
        ],
      },
      include: {
        product: true,
      },
    });
    return stockLevels as StockLevelEntity[];
  }

  async update(productId: string, variantId: string | null, quantity: number): Promise<StockLevelEntity> {
    const stockLevel = await this.prisma.stockLevel.update({
      where: {
        product_variant_unique: {
          product_id: productId || '',
          variant_id: variantId || '',
        },
      },
      data: { quantity },
    });
    return stockLevel as StockLevelEntity;
  }

  async adjust(
    productId: string,
    variantId: string | null,
    delta: number,
    type: string,
    refId?: string
  ): Promise<StockLevelEntity> {
    // Get current stock
    const current = await this.findByProduct(productId, variantId);

    // If no stock record exists, create one
    if (!current) {
      const stockLevel = await this.prisma.stockLevel.create({
        data: {
          product_id: productId ?? '',
          variant_id: variantId,
          quantity: delta >= 0 ? delta : 0,
          min_reorder_level: 0,
        },
      });

      // Record movement
      await this.prisma.stockMovement.create({
        data: {
          product_id: productId ?? '',
          variant_id: variantId,
          quantity: delta,
          type,
        },
      });

      return stockLevel as StockLevelEntity;
    }

    // Update existing
    const newQuantity = current.quantity + delta;
    const stockLevel = await this.prisma.stockLevel.update({
      where: {
        product_variant_unique: {
          product_id: productId || '',
          variant_id: variantId || '',
        },
      },
      data: { quantity: newQuantity >= 0 ? newQuantity : 0 },
    });

    // Record movement
    await this.prisma.stockMovement.create({
      data: {
        product_id: productId ?? '',
        variant_id: variantId,
        quantity: delta,
        type,
      },
    });

    return stockLevel as StockLevelEntity;
  }
}

