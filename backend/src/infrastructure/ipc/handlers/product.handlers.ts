import { getPrismaClient } from '@/config/prisma';
import { PrismaProductRepository } from '@/infrastructure/database/product.repository';
import { PrismaStockLevelRepository } from '@/infrastructure/database/stock.repository';
import {
  GetProductsUseCase,
  GetProductByIdUseCase,
  SearchProductsUseCase,
  CreateProductUseCase,
  UpdateProductUseCase,
  DeleteProductUseCase,
} from '@/application/use-cases/product.use-case';
import { checkLicenseExpiration } from '@/common/license-check';

const prisma = getPrismaClient();
const productRepository = new PrismaProductRepository(prisma);
const stockRepository = new PrismaStockLevelRepository(prisma);

// Use cases
const getProductsUseCase = new GetProductsUseCase(productRepository);
const getProductByIdUseCase = new GetProductByIdUseCase(productRepository);
const searchProductsUseCase = new SearchProductsUseCase(productRepository);
const createProductUseCase = new CreateProductUseCase(productRepository);
const updateProductUseCase = new UpdateProductUseCase(productRepository);
const deleteProductUseCase = new DeleteProductUseCase(productRepository);

export const productIpcHandlers = [
  {
    channel: 'product:list',
    handler: async (_event: any, params: any) => {
      return await getProductsUseCase.execute(params);
    },
  },
  {
    channel: 'product:get',
    handler: async (_event: any, { id }: { id: string }) => {
      return await getProductByIdUseCase.execute(id);
    },
  },
  {
    channel: 'product:search',
    handler: async (_event: any, { term, ...params }: any) => {
      return await searchProductsUseCase.execute(term, params);
    },
  },
  {
    channel: 'product:create',
    handler: async (_event: any, data: any) => {
      await checkLicenseExpiration();
      return await createProductUseCase.execute(data);
    },
  },
  {
    channel: 'product:update',
    handler: async (_event: any, { id, ...data }: any) => {
      await checkLicenseExpiration();
      return await updateProductUseCase.execute(id, data);
    },
  },
  {
    channel: 'product:delete',
    handler: async (_event: any, { id }: { id: string }) => {
      await checkLicenseExpiration();
      return await deleteProductUseCase.execute(id);
    },
  },
];


