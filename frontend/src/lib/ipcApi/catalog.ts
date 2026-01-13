import { invoke as invokeIpc } from '@/lib/ipcClient';

const invoke = <T = any>(channel: string, ...args: any[]): Promise<T> => {
  // Convert args array to single payload object if provided
  const payload = args.length > 0 ? args[0] : undefined;
  return invokeIpc<T>(channel, payload);
};

export type Product = {
  id: string;
  name: string;
  description?: string | null;
  sku?: string | null;
  barcode?: string | null;
  status?: string;
  categoryId?: string | null;
  category?: string | null;
  categoryDetails?: { id: string; name: string } | null;
  costPrice: number;
  sellPrice: number;
  price: number;
  cost: number;
  discountPrice?: number;
  unitOfMeasure?: string | null;
  minimumQuantity?: number;
  type: string;
  variants: any[];
  modifiers: any[];
  images?: Array<{
    id: string;
    url: string;
    altText: string | null;
    sortOrder: number;
  }>;
  serials?: any[];
  stockQuantity: number;
  stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  createdAt: Date;
  updatedAt: Date;
};

export type Category = {
  id: string;
  name: string;
  description: string | null;
  productCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export const catalogApi = {
  search: (term?: string, limit?: number) => 
    invoke<Product[]>('catalog:search', { term, limit }),
  
  get: (productId: string) =>
    invoke<Product>('catalog:get', { productId }),
  
  list: (params: {
    actorId: string;
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string | null;
    status?: string;
    minPrice?: number;
    maxPrice?: number;
    stockStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
    sortBy?: 'name' | 'price' | 'createdAt';
    sortOrder?: 'asc' | 'desc';
  }) => invoke<{ items: Product[]; meta: { page: number; limit: number; total: number; totalPages: number } }>('catalog:list', params),
  
  create: (payload: {
    name: string;
    description?: string | null;
    sku?: string | null;
    barcode?: string | null;
    categoryId?: string | null;
    status?: string;
    costPrice?: number;
    sellPrice?: number;
    discountPrice?: number;
    unitOfMeasure?: string | null;
    minimumQuantity?: number;
    type?: string;
    initialStock?: number;
    actorId: string;
  }) => invoke<Product>('catalog:create', payload),
  
  update: (payload: {
    productId: string;
    sku?: string | null;
    barcode?: string | null;
    name?: string;
    description?: string | null;
    categoryId?: string | null;
    status?: string;
    costPrice?: number;
    sellPrice?: number;
    discountPrice?: number;
    unitOfMeasure?: string | null;
    minimumQuantity?: number;
    type?: string;
    actorId: string;
  }) => invoke<Product>('catalog:update', payload),
  
  delete: (payload: { productId: string; actorId: string }) =>
    invoke<void>('catalog:delete', payload),
  
  uploadImage: (payload: {
    productId: string;
    filePath: string;
    filename: string;
    mimeType: string;
    size: number;
    actorId: string;
    altText?: string | null;
  }) => invoke<{ id: string; url: string; altText: string | null; sortOrder: number }>('catalog:upload-image', payload),
  
  selectImageFile: () =>
    invoke<{ filePath: string } | null>('catalog:select-image-file'),
  
  generateAutoBarcode: () =>
    invoke<string>('catalog:generate-auto-barcode'),
  
  categories: (params: { actorId: string; search?: string }) =>
    invoke<Category[]>('catalog:categories', params),
  
  createCategory: (payload: { name: string; description?: string | null; actorId: string }) =>
    invoke<Category>('catalog:categories:create', payload),
  
  updateCategory: (payload: { categoryId: string; name?: string; description?: string | null; actorId: string }) =>
    invoke<Category>('catalog:categories:update', payload),
  
  deleteCategory: (payload: { categoryId: string; actorId: string }) =>
    invoke<void>('catalog:categories:delete', payload),
};

