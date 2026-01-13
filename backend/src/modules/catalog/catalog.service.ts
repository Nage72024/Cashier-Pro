import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { getPrismaClient } from '@/config/prisma';
import { AppError } from '@/common/app-error';
import { assertPermission } from '@/common/permission';

const prisma = getPrismaClient();

const PRODUCTS_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'products');
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];

if (!fs.existsSync(PRODUCTS_UPLOAD_DIR)) {
  fs.mkdirSync(PRODUCTS_UPLOAD_DIR, { recursive: true });
}

const PRODUCT_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
type ProductStatus = (typeof PRODUCT_STATUSES)[number];
type SortBy = 'name' | 'price' | 'createdAt';
type SortOrder = 'asc' | 'desc';

export type ProductSearchPayload = {
  term?: string;
  limit?: number;
};

export type ProductLookupPayload = {
  productId: string;
};

export type ProductListParams = {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string | null;
  status?: ProductStatus;
  minPrice?: number;
  maxPrice?: number;
  stockStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  sortBy?: SortBy;
  sortOrder?: SortOrder;
};

export type CreateProductPayload = {
  name: string;
  description?: string | null;
  sku?: string | null;
  barcode?: string | null;
  categoryId?: string | null;
  status?: ProductStatus;
  costPrice?: number;
  sellPrice?: number;
  discountPrice?: number;
  unitOfMeasure?: string | null;
  minimumQuantity?: number;
  type?: string;
  initialStock?: number;
  actorId: string;
};

export type UpdateProductPayload = {
  productId: string;
  sku?: string | null;
  barcode?: string | null;
  name?: string;
  description?: string | null;
  categoryId?: string | null;
  status?: ProductStatus;
  costPrice?: number;
  sellPrice?: number;
  discountPrice?: number;
  unitOfMeasure?: string | null;
  minimumQuantity?: number;
  type?: string;
  actorId: string;
};

export type DeleteProductPayload = {
  productId: string;
  actorId: string;
};

export type UploadProductImagePayload = {
  productId: string;
  filePath: string;
  filename: string;
  mimeType: string;
  size: number;
  actorId: string;
  altText?: string | null;
};

export type CategoryListParams = {
  actorId: string;
  search?: string;
};

export type CreateCategoryPayload = {
  name: string;
  description?: string | null;
  actorId: string;
};

export type UpdateCategoryPayload = {
  categoryId: string;
  name?: string;
  description?: string | null;
  actorId: string;
};

export type DeleteCategoryPayload = {
  categoryId: string;
  actorId: string;
};

const defaultProductInclude = {
  category: true,
  variants: true,
  modifiers: true,
  images: true,
  serials: true,
  stockLevels: true,
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof defaultProductInclude;
}>;

const ensurePermission = async (userId: string | undefined, required: string, fallbacks: string[] = []) => {
  if (!userId) {
    throw new AppError('Missing user identifier for permission check', {
      code: 'USER_REQUIRED',
      statusCode: 400,
    });
  }
  const candidates = [required, ...fallbacks];

  for (const permission of candidates) {
    try {
      await assertPermission(userId, permission);
      return;
    } catch (error) {
      if (error instanceof AppError && error.code === 'PERMISSION_DENIED') {
        continue;
      }
      throw error;
    }
  }
  throw new AppError('Permission denied', { code: 'PERMISSION_DENIED', statusCode: 403 });
};

export class CatalogService {
  private serializeProduct(product: ProductWithRelations) {
    const totalQuantity =
      product.stockLevels?.reduce((sum, level) => sum + (level.quantity ?? 0), 0) ?? 0;
    const minReorder =
      product.stockLevels && product.stockLevels.length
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
      description: product.description,
      sku: product.sku,
      barcode: product.barcode,
      status: product.status as ProductStatus,
      categoryId: product.category_id,
      category: product.category?.name ?? null,
      categoryDetails: product.category
        ? { id: product.category.id, name: product.category.name }
        : null,
      costPrice: Number(product.cost_price),
      sellPrice: Number(product.sell_price),
      price: Number(product.sell_price),
      cost: Number(product.cost_price),
      discountPrice: Number(product.discount_price ?? 0),
      unitOfMeasure: product.unit_of_measure ?? null,
      minimumQuantity: Number(product.minimum_quantity ?? 0),
      type: product.type,
      images: [...product.images]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((image) => ({
          id: image.id,
          url: image.url,
          altText: image.alt_text,
          sortOrder: image.sort_order,
        })),
      variants: product.variants,
      modifiers: product.modifiers,
      serials: product.serials,
      stockQuantity: totalQuantity,
      stockStatus,
      createdAt: product.created_at,
      updatedAt: product.updated_at,
    };
  }

  private buildWhereClause(params: ProductListParams): Prisma.ProductWhereInput {
    const where: Prisma.ProductWhereInput = {
      deleted_at: null,
    };
    const andConditions: Prisma.ProductWhereInput[] = [];

    if (params.search) {
      const term = params.search.trim();
      andConditions.push({
        OR: [
          { name: { contains: term } },
          { barcode: { contains: term } },
          { sku: { contains: term } },
        ],
      });
    }

    if (params.categoryId) {
      where.category_id = params.categoryId;
    }

    if (params.status && PRODUCT_STATUSES.includes(params.status)) {
      where.status = params.status;
    }

    if (params.minPrice !== undefined && params.minPrice !== null) {
      where.sell_price = {
        ...(where.sell_price as Prisma.DecimalFilter | undefined),
        gte: params.minPrice,
      };
    }

    if (params.maxPrice !== undefined && params.maxPrice !== null) {
      where.sell_price = {
        ...(where.sell_price as Prisma.DecimalFilter | undefined),
        lte: params.maxPrice,
      };
    }

    if (andConditions.length) {
      where.AND = andConditions;
    }

    return where;
  }

  private buildOrderBy(sortBy?: SortBy, sortOrder?: SortOrder): Prisma.ProductOrderByWithRelationInput {
    const direction = sortOrder ?? 'asc';
    switch (sortBy) {
      case 'price':
        return { sell_price: direction };
      case 'createdAt':
        return { created_at: direction };
      default:
        return { name: direction };
    }
  }

  searchProducts(payload: ProductSearchPayload) {
    const limit = payload.limit ?? 25;
    const whereClause = payload.term
      ? {
          deleted_at: null,
          OR: [
            { name: { contains: payload.term } },
            { barcode: { equals: payload.term } },
            { sku: { equals: payload.term } },
          ],
        }
      : { deleted_at: null };

    return prisma.product
      .findMany({
        where: whereClause,
        take: limit,
        include: defaultProductInclude,
      })
      .then((products) => products.map((product) => this.serializeProduct(product)));
  }

  async listProducts(params: ProductListParams & { actorId: string }) {
    await ensurePermission(params.actorId, 'catalog.manage', ['catalog.read']);

    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 100) : 20;
    const where = this.buildWhereClause(params);
    const orderBy = this.buildOrderBy(params.sortBy, params.sortOrder);

    const skip = (page - 1) * limit;

    let allProducts = await prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: defaultProductInclude,
    });

    let serializedProducts = allProducts.map((product) => this.serializeProduct(product));

    if (params.stockStatus) {
      serializedProducts = serializedProducts.filter(
        (product) => product.stockStatus === params.stockStatus,
      );
    }

    const total = await prisma.product.count({ where });

    return {
      items: serializedProducts,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async generateAutoBarcode(): Promise<string> {
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      const timestamp = Date.now().toString(36).toUpperCase();
      const randomPart = randomUUID().replace(/-/g, '').substring(0, 8).toUpperCase();
      const barcode = `AUTO-${timestamp}-${randomPart}`;

      const existing = await prisma.product.findUnique({
        where: { barcode },
      });

      if (!existing) {
        return barcode;
      }

      attempts++;
    }

    throw new AppError('فشل توليد باركود تلقائي فريد', {
      code: 'BARCODE_GENERATION_FAILED',
      statusCode: 500,
    });
  }

  async createProduct(payload: CreateProductPayload) {
    await ensurePermission(payload.actorId, 'catalog.create', ['catalog.manage', 'catalog.write']);

    if (!payload.name?.trim()) {
      throw new AppError('Product name is required', {
        code: 'PRODUCT_NAME_REQUIRED',
        statusCode: 400,
      });
    }

    const normalizedSku = payload.sku?.trim() ?? null;
    let normalizedBarcode = payload.barcode?.trim() ?? null;

    if (payload.barcode === '' || payload.barcode === null) {
      normalizedBarcode = await this.generateAutoBarcode();
    }

    await this.ensureUniqueIdentifiers({
      sku: normalizedSku,
      barcode: normalizedBarcode,
    });

    if (payload.categoryId) {
      await this.ensureCategoryExists(payload.categoryId);
    }

    const status = PRODUCT_STATUSES.includes(payload.status ?? 'ACTIVE')
      ? payload.status ?? 'ACTIVE'
      : 'ACTIVE';

    const sellPrice = payload.sellPrice ?? payload.costPrice ?? 0;
    const costPrice = payload.costPrice ?? 0;

    try {
      const product = await prisma.$transaction(async (tx) => {
        const created = await tx.product.create({
          data: {
            name: payload.name.trim(),
            description: payload.description?.trim() ?? null,
            sku: normalizedSku,
            barcode: normalizedBarcode,
            status,
            category_id: payload.categoryId ?? null,
            type: payload.type ?? 'STANDARD',
            sell_price: sellPrice,
            cost_price: costPrice,
            discount_price: payload.discountPrice ?? 0,
            unit_of_measure: payload.unitOfMeasure?.trim() ?? null,
            minimum_quantity: payload.minimumQuantity ?? 0,
          },
        });

        const initialStock = Number.isFinite(payload.initialStock)
          ? Number(payload.initialStock)
          : 0;

        if (initialStock > 0) {
          await tx.stockLevel.create({
            data: {
              product_id: created.id,
              variant_id: null,
              quantity: Math.trunc(initialStock),
              min_reorder_level: 0,
            },
          });
        }

        return created;
      });

      const withRelations = await prisma.product.findUniqueOrThrow({
        where: { id: product.id },
        include: defaultProductInclude,
      });

      return this.serializeProduct(withRelations);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target) ? error.meta?.target[0] : undefined;
        if (target === 'sku') {
          throw new AppError('SKU مستخدم بالفعل لمنتج آخر', {
            code: 'DUPLICATE_SKU',
            statusCode: 409,
          });
        }
        if (target === 'barcode') {
          throw new AppError('الباركود مستخدم بالفعل لمنتج آخر', {
            code: 'DUPLICATE_BARCODE',
            statusCode: 409,
          });
        }
      }
      throw error;
    }
  }

  async updateProduct(payload: UpdateProductPayload) {
    await ensurePermission(payload.actorId, 'catalog.update', ['catalog.manage', 'catalog.write']);

    const product = await prisma.product.findUnique({
      where: { id: payload.productId, deleted_at: null },
      include: defaultProductInclude,
    });

    if (!product) {
      throw new AppError('Product not found', { code: 'PRODUCT_NOT_FOUND', statusCode: 404 });
    }

    const normalizedSku = payload.sku?.trim() ?? null;
    const normalizedBarcode = payload.barcode?.trim() ?? null;

    await this.ensureUniqueIdentifiers(
      {
        sku: normalizedSku,
        barcode: normalizedBarcode,
      },
      payload.productId,
    );

    if (payload.categoryId) {
      await this.ensureCategoryExists(payload.categoryId);
    }

    const data: Prisma.ProductUpdateInput = {};

    if (payload.name !== undefined) data.name = payload.name.trim();
    if (payload.description !== undefined) data.description = payload.description?.trim() ?? null;
    if (payload.sku !== undefined) data.sku = normalizedSku;
    if (payload.barcode !== undefined) data.barcode = normalizedBarcode;

    if (payload.status && PRODUCT_STATUSES.includes(payload.status)) {
      data.status = payload.status;
    }

    if (payload.categoryId !== undefined) {
      data.category = payload.categoryId
        ? { connect: { id: payload.categoryId } }
        : { disconnect: true };
    }

    if (payload.sellPrice !== undefined) {
      data.sell_price = payload.sellPrice;
    }

    if (payload.costPrice !== undefined) {
      data.cost_price = payload.costPrice;
    }

    if (payload.discountPrice !== undefined) {
      data.discount_price = payload.discountPrice;
    }

    if (payload.unitOfMeasure !== undefined) {
      data.unit_of_measure = payload.unitOfMeasure?.trim() ?? null;
    }

    if (payload.minimumQuantity !== undefined) {
      data.minimum_quantity = payload.minimumQuantity;
    }

    if (payload.type) {
      data.type = payload.type;
    }

    const updated = await prisma.product.update({
      where: { id: payload.productId },
      data,
      include: defaultProductInclude,
    });

    return this.serializeProduct(updated);
  }

  async deleteProduct(payload: DeleteProductPayload) {
    await ensurePermission(payload.actorId, 'catalog.delete', ['catalog.manage', 'catalog.write']);

    const product = await prisma.product.findUnique({
      where: { id: payload.productId, deleted_at: null },
    });

    if (!product) {
      throw new AppError('Product not found', { code: 'PRODUCT_NOT_FOUND', statusCode: 404 });
    }

    await prisma.product.update({
      where: { id: payload.productId },
      data: { deleted_at: new Date(), status: 'INACTIVE' },
    });
  }

  async uploadImage(payload: UploadProductImagePayload) {
    await ensurePermission(payload.actorId, 'catalog.upload_image', ['catalog.manage', 'catalog.write']);

    if (!ALLOWED_IMAGE_TYPES.includes(payload.mimeType)) {
      throw new AppError('Invalid image type. Only PNG and JPG are supported.', {
        code: 'INVALID_IMAGE_TYPE',
        statusCode: 400,
      });
    }

    const product = await prisma.product.findUnique({
      where: { id: payload.productId, deleted_at: null },
    });

    if (!product) {
      throw new AppError('Product not found', { code: 'PRODUCT_NOT_FOUND', statusCode: 404 });
    }

    if (!fs.existsSync(payload.filePath)) {
      throw new AppError('File not found on disk', { code: 'FILE_NOT_FOUND', statusCode: 404 });
    }

    // Get file stats for size
    const fileStats = fs.statSync(payload.filePath);
    const fileSize = fileStats.size;

    const extension = path.extname(payload.filename) || '.png';
    const filename = `product-${payload.productId}-${Date.now()}${extension}`;
    const destination = path.join(PRODUCTS_UPLOAD_DIR, filename);

    fs.copyFileSync(payload.filePath, destination);

    const relativePath = path.relative(process.cwd(), destination);
    const sortOrder = await prisma.productImage.count({
      where: { product_id: payload.productId },
    });

    const image = await prisma.productImage.create({
      data: {
        product_id: payload.productId,
        url: relativePath,
        alt_text: payload.altText ?? null,
        sort_order: sortOrder,
        uploaded_by: payload.actorId,
      },
    });

    return {
      id: image.id,
      url: relativePath,
      altText: image.alt_text,
      sortOrder: image.sort_order,
    };
  }

  async listCategories(params: CategoryListParams) {
    await ensurePermission(params.actorId, 'catalog.manage', ['catalog.read']);

    const where: Prisma.CategoryWhereInput = { deleted_at: null };
    if (params.search?.trim()) {
      const term = params.search.trim();
      where.name = {
        contains: term,
      };
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      description: category.description ?? null,
      productCount: category._count?.products ?? 0,
      createdAt: category.created_at,
      updatedAt: category.updated_at,
    }));
  }

  async createCategory(payload: CreateCategoryPayload) {
    await ensurePermission(payload.actorId, 'catalog.create', ['catalog.manage', 'catalog.write']);

    const normalizedName = payload.name?.trim();
    if (!normalizedName) {
      throw new AppError('Category name is required', {
        code: 'CATEGORY_NAME_REQUIRED',
        statusCode: 400,
      });
    }

    const existing = await prisma.category.findFirst({
      where: {
        name: normalizedName,
        deleted_at: null,
      },
    });

    if (existing) {
      throw new AppError('Category name already exists', {
        code: 'CATEGORY_NAME_EXISTS',
        statusCode: 409,
      });
    }

    const category = await prisma.category.create({
      data: {
        name: normalizedName,
        description: payload.description?.trim() ?? null,
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return {
      id: category.id,
      name: category.name,
      description: category.description ?? null,
      productCount: category._count?.products ?? 0,
      createdAt: category.created_at,
      updatedAt: category.updated_at,
    };
  }

  async updateCategory(payload: UpdateCategoryPayload) {
    await ensurePermission(payload.actorId, 'catalog.update', ['catalog.manage', 'catalog.write']);

    const category = await prisma.category.findUnique({
      where: { id: payload.categoryId, deleted_at: null },
    });

    if (!category) {
      throw new AppError('Category not found', { code: 'CATEGORY_NOT_FOUND', statusCode: 404 });
    }

    const normalizedName = payload.name?.trim();
    if (normalizedName) {
      const duplicate = await prisma.category.findFirst({
        where: {
          id: { not: payload.categoryId },
          name: normalizedName,
          deleted_at: null,
        },
      });

      if (duplicate) {
        throw new AppError('Category name already exists', {
          code: 'CATEGORY_NAME_EXISTS',
          statusCode: 409,
        });
      }
    }

    const updated = await prisma.category.update({
      where: { id: payload.categoryId },
      data: {
        name: normalizedName ?? category.name,
        description:
          payload.description === undefined ? category.description : payload.description?.trim() ?? null,
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      description: updated.description ?? null,
      productCount: updated._count?.products ?? 0,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
    };
  }

  async deleteCategory(payload: DeleteCategoryPayload) {
    await ensurePermission(payload.actorId, 'catalog.delete', ['catalog.manage', 'catalog.write']);

    const category = await prisma.category.findUnique({
      where: { id: payload.categoryId, deleted_at: null },
    });

    if (!category) {
      throw new AppError('Category not found', { code: 'CATEGORY_NOT_FOUND', statusCode: 404 });
    }

    const productsCount = await prisma.product.count({
      where: { category_id: payload.categoryId, deleted_at: null },
    });

    if (productsCount > 0) {
      throw new AppError('Cannot delete a category with active products', {
        code: 'CATEGORY_IN_USE',
        statusCode: 409,
      });
    }

    await prisma.category.update({
      where: { id: payload.categoryId },
      data: {
        deleted_at: new Date(),
      },
    });
  }

  private async ensureUniqueIdentifiers(
    identifiers: { sku?: string | null; barcode?: string | null },
    productIdToIgnore?: string,
  ) {
    if (identifiers.sku) {
      const skuWhere: Prisma.ProductWhereInput = {
        sku: identifiers.sku,
        deleted_at: null,
      };
      if (productIdToIgnore) {
        skuWhere.NOT = { id: productIdToIgnore };
      }

      const existingSku = await prisma.product.findFirst({ where: skuWhere });

      if (existingSku) {
        throw new AppError('Duplicate SKU detected', {
          code: 'DUPLICATE_SKU',
          statusCode: 409,
        });
      }
    }

    if (identifiers.barcode) {
      const barcodeWhere: Prisma.ProductWhereInput = {
        barcode: identifiers.barcode,
        deleted_at: null,
      };
      if (productIdToIgnore) {
        barcodeWhere.NOT = { id: productIdToIgnore };
      }

      const existingBarcode = await prisma.product.findFirst({ where: barcodeWhere });

      if (existingBarcode) {
        throw new AppError('Duplicate barcode detected', {
          code: 'DUPLICATE_BARCODE',
          statusCode: 409,
        });
      }
    }
  }

  private async ensureCategoryExists(categoryId: string) {
    const category = await prisma.category.findUnique({
      where: { id: categoryId, deleted_at: null },
    });

    if (!category) {
      throw new AppError('Category not found', { code: 'CATEGORY_NOT_FOUND', statusCode: 404 });
    }
  }

  async getProduct(payload: ProductLookupPayload) {
    const product = await prisma.product.findUnique({
      where: { id: payload.productId },
      include: defaultProductInclude,
    });

    if (!product) {
      throw new AppError('Product not found', { code: 'PRODUCT_NOT_FOUND', statusCode: 404 });
    }

    return this.serializeProduct(product);
  }
}

export const catalogService = new CatalogService();

