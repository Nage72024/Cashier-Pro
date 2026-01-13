import { IRepository } from './repository.interface';
import { ProductEntity, CategoryEntity, StockLevelEntity, StockMovementEntity } from '../entities/product.entity';
import { PaginationParams, PaginatedResult } from '../types/common.types';

export interface IProductRepository extends IRepository<ProductEntity> {
  findByBarcode(barcode: string): Promise<ProductEntity | null>;
  findBySku(sku: string): Promise<ProductEntity | null>;
  search(term: string, params?: PaginationParams): Promise<PaginatedResult<ProductEntity>>;
  findByCategory(categoryId: string, params?: PaginationParams): Promise<PaginatedResult<ProductEntity>>;
  updateStock(productId: string, variantId: string | null, quantity: number): Promise<void>;
}

export interface ICategoryRepository extends IRepository<CategoryEntity> {
  findByName(name: string): Promise<CategoryEntity | null>;
}

export interface IStockLevelRepository {
  findByProduct(productId: string, variantId?: string | null): Promise<StockLevelEntity | null>;
  findLowStock(threshold?: number): Promise<StockLevelEntity[]>;
  update(productId: string, variantId: string | null, quantity: number): Promise<StockLevelEntity>;
  adjust(productId: string, variantId: string | null, delta: number, type: string, refId?: string): Promise<StockLevelEntity>;
}

export interface IStockMovementRepository {
  create(movement: Partial<StockMovementEntity>): Promise<StockMovementEntity>;
  findByProduct(productId: string, params?: PaginationParams): Promise<PaginatedResult<StockMovementEntity>>;
  findByType(type: string, params?: PaginationParams): Promise<PaginatedResult<StockMovementEntity>>;
}


