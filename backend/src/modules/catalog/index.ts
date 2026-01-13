import { dialog, BrowserWindow } from 'electron';
import type { IpcMainInvokeEvent } from 'electron';
import {
  catalogService,
  type CategoryListParams,
  type CreateCategoryPayload,
  type CreateProductPayload,
  type DeleteCategoryPayload,
  type DeleteProductPayload,
  type ProductListParams,
  type ProductLookupPayload,
  type ProductSearchPayload,
  type UpdateCategoryPayload,
  type UpdateProductPayload,
  type UploadProductImagePayload,
} from './catalog.service';
import { checkLicenseExpiration } from '@/common/license-check';

type IpcHandler = {
  channel: string;
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<any>;
};

export const buildCatalogHandlers = (): IpcHandler[] => [
  {
    channel: 'catalog:search',
    handler: async (_event, payload) =>
      catalogService.searchProducts(payload as ProductSearchPayload),
  },
  {
    channel: 'catalog:get',
    handler: async (_event, payload) => catalogService.getProduct(payload as ProductLookupPayload),
  },
  {
    channel: 'catalog:list',
    handler: async (_event, payload) =>
      catalogService.listProducts(payload as ProductListParams & { actorId: string }),
  },
  {
    channel: 'catalog:create',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return catalogService.createProduct(payload as CreateProductPayload);
    },
  },
  {
    channel: 'catalog:update',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return catalogService.updateProduct(payload as UpdateProductPayload);
    },
  },
  {
    channel: 'catalog:delete',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return catalogService.deleteProduct(payload as DeleteProductPayload);
    },
  },
  {
    channel: 'catalog:upload-image',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return catalogService.uploadImage(payload as UploadProductImagePayload);
    },
  },
  {
    channel: 'catalog:select-image-file',
    handler: async (event) => {
      const window = BrowserWindow.fromWebContents(event.sender);
      const dialogOptions: Electron.OpenDialogOptions = {
        title: 'اختر صورة المنتج',
        filters: [
          { name: 'الصور', extensions: ['png', 'jpg', 'jpeg'] },
          { name: 'كل الملفات', extensions: ['*'] },
        ],
        properties: ['openFile'],
      };
      
      const result = window
        ? await dialog.showOpenDialog(window, dialogOptions)
        : await dialog.showOpenDialog(dialogOptions);

      if (result.canceled || result.filePaths.length === 0) {
        return null;
      }

      const filePath = result.filePaths[0];
      return { filePath };
    },
  },
  {
    channel: 'catalog:generate-auto-barcode',
    handler: async () => catalogService.generateAutoBarcode(),
  },
  {
    channel: 'catalog:categories',
    handler: async (_event, payload) =>
      catalogService.listCategories(payload as CategoryListParams),
  },
  {
    channel: 'catalog:categories:create',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return catalogService.createCategory(payload as CreateCategoryPayload);
    },
  },
  {
    channel: 'catalog:categories:update',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return catalogService.updateCategory(payload as UpdateCategoryPayload);
    },
  },
  {
    channel: 'catalog:categories:delete',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return catalogService.deleteCategory(payload as DeleteCategoryPayload);
    },
  },
];

