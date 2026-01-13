import { prisma } from '@/config/prisma';
import { Decimal } from '@prisma/client/runtime/library';

const DEFAULT_STORE_ID = 'default-store';
const DEFAULT_PRINT_ID = 'default-print';

export type StoreSettingsData = {
  storeName: string;
  logo?: string | null;
  storeMode: string;
  currency: string;
  vatRate: number;
  configJson?: Record<string, unknown> | null;
};

export type PrintSettingsData = {
  paperSize: string;
  autoPrint: boolean;
  autoOpenDrawer: boolean;
  headerMessage?: string | null;
  footerMessage?: string | null;
};

export type UpdateStoreSettingsPayload = {
  storeName?: string;
  logo?: string | null;
  storeMode?: string;
  currency?: string;
  vatRate?: number;
  configJson?: Record<string, unknown> | null;
};

export type UpdatePrintSettingsPayload = {
  paperSize?: string;
  autoPrint?: boolean;
  autoOpenDrawer?: boolean;
  headerMessage?: string | null;
  footerMessage?: string | null;
};

export class SettingsService {
  async getStoreSettings(): Promise<StoreSettingsData> {
    const settings = await prisma.storeSettings.findFirst();

    if (!settings) {
      // Return defaults if not found
      return {
        storeName: 'My Smart Store',
        logo: null,
        storeMode: 'Retail',
        currency: 'EGP',
        vatRate: 0.15,
        configJson: null,
      };
    }

    let configJson: Record<string, unknown> | null = null;
    if (settings.config_json) {
      try {
        configJson = JSON.parse(settings.config_json) as Record<string, unknown>;
      } catch {
        configJson = null;
      }
    }

    return {
      storeName: settings.store_name,
      logo: settings.logo,
      storeMode: settings.store_mode,
      currency: settings.currency,
      vatRate: Number(settings.vat_rate),
      configJson,
    };
  }

  async updateStoreSettings(payload: UpdateStoreSettingsPayload): Promise<StoreSettingsData> {
    const existing = await prisma.storeSettings.findFirst();

    const configJsonStr = payload.configJson ? JSON.stringify(payload.configJson) : existing?.config_json ?? null;

    const updateData: any = {};
    if (payload.storeName !== undefined) updateData.store_name = payload.storeName;
    if (payload.logo !== undefined) updateData.logo = payload.logo;
    if (payload.storeMode !== undefined) updateData.store_mode = payload.storeMode;
    if (payload.currency !== undefined) updateData.currency = payload.currency;
    if (payload.vatRate !== undefined) updateData.vat_rate = new Decimal(payload.vatRate);
    if (configJsonStr !== undefined) updateData.config_json = configJsonStr;

    const settings = await prisma.storeSettings.upsert({
      where: { id: existing?.id || DEFAULT_STORE_ID },
      update: updateData,
      create: {
        id: DEFAULT_STORE_ID,
        store_name: payload.storeName ?? 'My Smart Store',
        logo: payload.logo ?? null,
        store_mode: payload.storeMode ?? 'Retail',
        currency: payload.currency ?? 'EGP',
        vat_rate: new Decimal(payload.vatRate ?? 0.15),
        config_json: configJsonStr,
      },
    });

    let configJson: Record<string, unknown> | null = null;
    if (settings.config_json) {
      try {
        configJson = JSON.parse(settings.config_json) as Record<string, unknown>;
      } catch {
        configJson = null;
      }
    }

    return {
      storeName: settings.store_name,
      logo: settings.logo,
      storeMode: settings.store_mode,
      currency: settings.currency,
      vatRate: Number(settings.vat_rate),
      configJson,
    };
  }

  async getPrintSettings(): Promise<PrintSettingsData> {
    const settings = await prisma.printSettings.findFirst();

    if (!settings) {
      // Return defaults if not found
      return {
        paperSize: '80mm',
        autoPrint: false,
        autoOpenDrawer: false,
        headerMessage: null,
        footerMessage: null,
      };
    }

    return {
      paperSize: settings.paper_size,
      autoPrint: settings.auto_print,
      autoOpenDrawer: settings.auto_open_drawer,
      headerMessage: settings.header_message,
      footerMessage: settings.footer_message,
    };
  }

  async updatePrintSettings(payload: UpdatePrintSettingsPayload): Promise<PrintSettingsData> {
    const existing = await prisma.printSettings.findFirst();

    const updateData: any = {};
    if (payload.paperSize !== undefined) updateData.paper_size = payload.paperSize;
    if (payload.autoPrint !== undefined) updateData.auto_print = payload.autoPrint;
    if (payload.autoOpenDrawer !== undefined) updateData.auto_open_drawer = payload.autoOpenDrawer;
    if (payload.headerMessage !== undefined) updateData.header_message = payload.headerMessage;
    if (payload.footerMessage !== undefined) updateData.footer_message = payload.footerMessage;

    const settings = await prisma.printSettings.upsert({
      where: { id: existing?.id || DEFAULT_PRINT_ID },
      update: updateData,
      create: {
        id: DEFAULT_PRINT_ID,
        paper_size: payload.paperSize ?? '80mm',
        auto_print: payload.autoPrint ?? false,
        auto_open_drawer: payload.autoOpenDrawer ?? false,
        header_message: payload.headerMessage ?? null,
        footer_message: payload.footerMessage ?? null,
      },
    });

    return {
      paperSize: settings.paper_size,
      autoPrint: settings.auto_print,
      autoOpenDrawer: settings.auto_open_drawer,
      headerMessage: settings.header_message,
      footerMessage: settings.footer_message,
    };
  }
}

export const settingsService = new SettingsService();

