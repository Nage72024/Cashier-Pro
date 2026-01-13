import { IStockLevelRepository, IStockMovementRepository } from '@/core/interfaces/product-repository.interface';
import { StockLevelEntity, StockMovementEntity } from '@/core/entities/product.entity';

export class AdjustStockUseCase {
  constructor(
    private stockLevelRepository: IStockLevelRepository,
    private stockMovementRepository: IStockMovementRepository
  ) {}

  async execute(
    productId: string,
    variantId: string | null,
    quantity: number,
    reason?: string
  ): Promise<StockLevelEntity> {
    // Get current stock
    const currentStock = await this.stockLevelRepository.findByProduct(productId, variantId);
    
    if (!currentStock) {
      throw new Error('Stock level not found for this product');
    }

    // Calculate delta
    const delta = quantity - currentStock.quantity;

    // Adjust stock
    const updatedStock = await this.stockLevelRepository.adjust(
      productId,
      variantId,
      delta,
      'ADJUSTMENT'
    );

    // Record movement
    await this.stockMovementRepository.create({
      product_id: productId,
      variant_id: variantId,
      quantity: delta,
      type: 'ADJUSTMENT',
      notes: reason || 'Manual adjustment',
    });

    return updatedStock;
  }
}

export class GetLowStockProductsUseCase {
  constructor(private stockLevelRepository: IStockLevelRepository) {}

  async execute(): Promise<StockLevelEntity[]> {
    return await this.stockLevelRepository.findLowStock();
  }
}

export class GetStockMovementHistoryUseCase {
  constructor(private stockMovementRepository: IStockMovementRepository) {}

  async execute(productId: string, limit: number = 50) {
    return await this.stockMovementRepository.findByProduct(productId, {
      page: 1,
      limit,
      sortBy: 'created_at',
      sortOrder: 'desc',
    });
  }
}


