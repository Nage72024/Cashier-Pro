import { prisma } from '@/config/prisma';
import { Prisma } from '@prisma/client';

export type StockMovementType = 
  | 'SALE' 
  | 'PURCHASE' 
  | 'RETURN' 
  | 'ADJUSTMENT' 
  | 'DAMAGED' 
  | 'LOSS' 
  | 'TRANSFER' 
  | 'STOCKTAKE';

export type StockAdjustmentPayload = {
  productId: string;
  variantId?: string | null;
  quantity: number;
  referenceId?: string | null;
  reason: StockMovementType;
};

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

export class InventoryService {
  async adjustStock(payload: StockAdjustmentPayload) {
    if (payload.quantity === 0) {
      throw new Error('Quantity must not be zero');
    }

    return prisma.$transaction(async (tx) => {
      // Check for locked or active stocktake session
      const activeSession = await tx.stockCountSession.findFirst({
        where: {
          OR: [
            { status: 'IN_PROGRESS' },
            { status: 'LOCKED' },
          ],
        },
      });

      if (activeSession) {
        throw new Error('Cannot adjust stock during active or locked stocktake session');
      }

      const variantId = payload.variantId ?? null;
      const existingStockLevel = await tx.stockLevel.findFirst({
        where: {
          product_id: payload.productId,
          variant_id: variantId,
        },
      });

      const stockLevel = existingStockLevel
        ? await tx.stockLevel.update({
            where: { id: existingStockLevel.id },
            data: {
              quantity: { increment: payload.quantity },
            },
          })
        : await tx.stockLevel.create({
            data: {
              product_id: payload.productId,
              variant_id: variantId,
              quantity: payload.quantity,
              min_reorder_level: 0,
            },
          });

      if (stockLevel.quantity < 0) {
        throw new Error('Insufficient stock');
      }

      const movement = await tx.stockMovement.create({
        data: {
          product_id: payload.productId,
          variant_id: payload.variantId ?? null,
          quantity: payload.quantity,
          type: payload.reason,
          ref_id: payload.referenceId ?? null,
        },
      });

      return { stockLevel, movement };
    });
  }

  getStockLevels(productId: string) {
    return prisma.stockLevel.findMany({
      where: { product_id: productId },
    });
  }

  async listMovements(params?: { productId?: string; variantId?: string | null; type?: StockMovementType | null; from?: string | null; to?: string | null; refId?: string | null; limit?: number }) {
    const where: Prisma.StockMovementWhereInput = {};

    if (params?.productId) {
      where.product_id = params.productId;
    }

    if (params?.variantId !== null && params?.variantId !== undefined) {
      where.variant_id = params.variantId;
    }

    if (params?.type) {
      where.type = params.type;
    }

    if (params?.refId) {
      where.ref_id = params.refId;
    }

    if (params?.from || params?.to) {
      where.created_at = {};
      if (params.from) {
        where.created_at.gte = new Date(params.from);
      }
      if (params.to) {
        where.created_at.lte = new Date(params.to);
      }
    }

    return prisma.stockMovement.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
        variant: {
          select: {
            id: true,
            color: true,
            size: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: params?.limit ?? 50,
    });
  }

  async listStock(params?: ListStockParams) {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 50;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.ProductWhereInput = {
      deleted_at: null,
    };

    if (params?.categoryId) {
      where.category_id = params.categoryId;
    }

    if (params?.search) {
      const searchTerm = params.search.trim();
      where.OR = [
        { name: { contains: searchTerm } },
        { sku: { contains: searchTerm } },
        { barcode: { contains: searchTerm } },
      ];
    }

    // Get products with stock levels
    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        stockLevels: {
          where: { deleted_at: null },
        },
      },
      skip,
      take: limit,
      orderBy: { name: 'asc' },
    });

    // Calculate stock status and filter
    const stockItems = products
      .map((product) => {
        const totalQuantity = product.stockLevels.reduce(
          (sum, level) => sum + (level.quantity ?? 0),
          0,
        );
        const minReorder = product.stockLevels.length
          ? Math.min(...product.stockLevels.map((level) => level.min_reorder_level ?? 0))
          : 0;

        let stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
        if (totalQuantity <= 0) {
          stockStatus = 'OUT_OF_STOCK';
        } else if (minReorder > 0 && totalQuantity <= minReorder) {
          stockStatus = 'LOW_STOCK';
        } else {
          stockStatus = 'IN_STOCK';
        }

        return {
          id: product.id,
          name: product.name,
          sku: product.sku,
          barcode: product.barcode,
          categoryId: product.category_id,
          categoryName: product.category?.name ?? null,
          quantity: totalQuantity,
          stockStatus,
          minReorderLevel: minReorder,
          cost: Number(product.cost_price ?? 0),
          price: Number(product.sell_price ?? 0),
        };
      })
      .filter((item) => {
        // Filter by stock status
        if (params?.stockStatus && item.stockStatus !== params.stockStatus) {
          return false;
        }

        // Filter by quantity range
        if (params?.minQuantity !== null && params?.minQuantity !== undefined) {
          if (item.quantity < params.minQuantity) return false;
        }
        if (params?.maxQuantity !== null && params?.maxQuantity !== undefined) {
          if (item.quantity > params.maxQuantity) return false;
        }

        return true;
      });

    // Get total count for pagination (count all products matching the where clause, not just filtered items)
    const total = await prisma.product.count({ where });

    return {
      items: stockItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async listAllMovements(params?: ListMovementsParams) {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: Prisma.StockMovementWhereInput = {};

    if (params?.productId) {
      where.product_id = params.productId;
    }

    if (params?.variantId !== null && params?.variantId !== undefined) {
      where.variant_id = params.variantId;
    }

    if (params?.type) {
      where.type = params.type;
    }

    if (params?.refId) {
      where.ref_id = params.refId;
    }

    if (params?.from || params?.to) {
      where.created_at = {};
      if (params.from) {
        where.created_at.gte = new Date(params.from);
      }
      if (params.to) {
        where.created_at.lte = new Date(params.to);
      }
    }

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
          variant: {
            select: {
              id: true,
              color: true,
              size: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      prisma.stockMovement.count({ where }),
    ]);

    return {
      items: movements.map((movement) => ({
        id: movement.id,
        productId: movement.product_id,
        productName: movement.product?.name ?? null,
        productSku: movement.product?.sku ?? null,
        variantId: movement.variant_id,
        variantInfo: movement.variant
          ? `${movement.variant.color ?? ''} ${movement.variant.size ?? ''}`.trim() || null
          : null,
        quantity: movement.quantity,
        type: movement.type as StockMovementType,
        refId: movement.ref_id,
        createdAt: movement.created_at,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getLowStockProducts(params?: { categoryId?: string | null; search?: string | null; page?: number; limit?: number }) {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      deleted_at: null,
    };

    if (params?.categoryId) {
      where.category_id = params.categoryId;
    }

    if (params?.search) {
      const searchTerm = params.search.trim();
      where.OR = [
        { name: { contains: searchTerm } },
        { sku: { contains: searchTerm } },
        { barcode: { contains: searchTerm } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        stockLevels: {
          where: { deleted_at: null },
        },
      },
      skip,
      take: limit,
      orderBy: { name: 'asc' },
    });

    // Filter products with low stock
    const lowStockItems = products
      .map((product) => {
        const totalQuantity = product.stockLevels.reduce(
          (sum, level) => sum + (level.quantity ?? 0),
          0,
        );
        const minReorder = product.stockLevels.length
          ? Math.min(...product.stockLevels.map((level) => level.min_reorder_level ?? 0))
          : 0;

        let stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
        if (totalQuantity <= 0) {
          stockStatus = 'OUT_OF_STOCK';
        } else if (minReorder > 0 && totalQuantity <= minReorder) {
          stockStatus = 'LOW_STOCK';
        } else {
          stockStatus = 'IN_STOCK';
        }

        return {
          id: product.id,
          name: product.name,
          sku: product.sku,
          barcode: product.barcode,
          categoryId: product.category_id,
          categoryName: product.category?.name ?? null,
          quantity: totalQuantity,
          stockStatus,
          minReorderLevel: minReorder,
          cost: Number(product.cost_price ?? 0),
          price: Number(product.sell_price ?? 0),
        };
      })
      .filter((item) => {
        // Only include items where quantity is less than or equal to min_reorder_level
        // or if min_reorder_level is 0 but quantity is 0
        return item.minReorderLevel > 0
          ? item.quantity <= item.minReorderLevel
          : item.quantity === 0;
      });

    const total = await prisma.product.count({ where });

    return {
      items: lowStockItems,
      pagination: {
        page,
        limit,
        total: lowStockItems.length,
        totalPages: Math.ceil(lowStockItems.length / limit),
      },
    };
  }
}

export const inventoryService = new InventoryService();

