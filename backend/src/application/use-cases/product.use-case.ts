import { IProductRepository } from '@/core/interfaces/product-repository.interface';
import { ProductEntity } from '@/core/entities/product.entity';
import { PaginationParams, PaginatedResult } from '@/core/types/common.types';

export class GetProductsUseCase {
  constructor(private productRepository: IProductRepository) {}

  async execute(params?: PaginationParams): Promise<PaginatedResult<ProductEntity>> {
    return await this.productRepository.findAll(params);
  }
}

export class GetProductByIdUseCase {
  constructor(private productRepository: IProductRepository) {}

  async execute(id: string): Promise<ProductEntity | null> {
    return await this.productRepository.findById(id);
  }
}

export class SearchProductsUseCase {
  constructor(private productRepository: IProductRepository) {}

  async execute(term: string, params?: PaginationParams): Promise<PaginatedResult<ProductEntity>> {
    return await this.productRepository.search(term, params);
  }
}

export class CreateProductUseCase {
  constructor(private productRepository: IProductRepository) {}

  async execute(productData: Partial<ProductEntity>): Promise<ProductEntity> {
    // Validation logic here
    if (!productData.name) {
      throw new Error('Product name is required');
    }
    
    return await this.productRepository.create(productData);
  }
}

export class UpdateProductUseCase {
  constructor(private productRepository: IProductRepository) {}

  async execute(id: string, productData: Partial<ProductEntity>): Promise<ProductEntity> {
    const existing = await this.productRepository.findById(id);
    if (!existing) {
      throw new Error('Product not found');
    }
    
    return await this.productRepository.update(id, productData);
  }
}

export class DeleteProductUseCase {
  constructor(private productRepository: IProductRepository) {}

  async execute(id: string): Promise<void> {
    const existing = await this.productRepository.findById(id);
    if (!existing) {
      throw new Error('Product not found');
    }
    
    await this.productRepository.softDelete(id);
  }
}


