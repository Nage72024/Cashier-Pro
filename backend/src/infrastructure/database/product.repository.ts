import { PrismaClient } from '@prisma/client';
import { IProductRepository } from '@/core/interfaces/product-repository.interface';
import { ProductEntity } from '@/core/entities/product.entity';
import { PaginationParams, PaginatedResult } from '@/core/types/common.types';

export class PrismaProductRepository implements IProductRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string): Promise<ProductEntity | null> {
    const product = await this.prisma.product.findUnique({
      where: { id, deleted_at: null },
      include: {
        category: true,
        variants: true,
        images: true,
      },
    });
    return product as any as ProductEntity | null;
  }

  async findAll(params?: PaginationParams): Promise<PaginatedResult<ProductEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const sortBy = params?.sortBy || 'created_at';
    const sortOrder = params?.sortOrder || 'desc';

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where: { deleted_at: null },
        include: {
          category: true,
          variants: true,
          images: true,
        },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.product.count({ where: { deleted_at: null } }),
    ]);

    return {
      data: products as any as ProductEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: Partial<ProductEntity>): Promise<ProductEntity> {
    const product = await this.prisma.product.create({
      data: data as any,
    });
    return product as any as ProductEntity;
  }

  async update(id: string, data: Partial<ProductEntity>): Promise<ProductEntity> {
    const product = await this.prisma.product.update({
      where: { id },
      data: data as any,
    });
    return product as any as ProductEntity;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.product.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.product.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async findByBarcode(barcode: string): Promise<ProductEntity | null> {
    const product = await this.prisma.product.findUnique({
      where: { barcode, deleted_at: null },
    });
    return product as any as ProductEntity | null;
  }

  async findBySku(sku: string): Promise<ProductEntity | null> {
    const product = await this.prisma.product.findUnique({
      where: { sku, deleted_at: null },
    });
    return product as any as ProductEntity | null;
  }

  async findByCategory(categoryId: string, params?: PaginationParams): Promise<PaginatedResult<ProductEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where: {
          category_id: categoryId,
          deleted_at: null,
        },
        include: {
          category: true,
        },
        skip,
        take: limit,
      }),
      this.prisma.product.count({
        where: {
          category_id: categoryId,
          deleted_at: null,
        },
      }),
    ]);

    return {
      data: products as any as ProductEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async search(term: string, params?: PaginationParams): Promise<PaginatedResult<ProductEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where: {
          deleted_at: null,
          OR: [
            { name: { contains: term } },
            { sku: { contains: term } },
            { barcode: { contains: term } },
          ],
        },
        skip,
        take: limit,
      }),
      this.prisma.product.count({
        where: {
          deleted_at: null,
          OR: [
            { name: { contains: term } },
            { sku: { contains: term } },
            { barcode: { contains: term } },
          ],
        },
      }),
    ]);

    return {
      data: products as any as ProductEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStock(productId: string, variantId: string | null, quantity: number): Promise<void> {
    await this.prisma.stockLevel.update({
      where: {
        product_variant_unique: {
          product_id: productId || '',
          variant_id: variantId || '',
        },
      },
      data: { quantity },
    });
  }
}

