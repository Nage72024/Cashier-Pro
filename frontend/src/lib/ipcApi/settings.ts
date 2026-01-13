import { invoke } from '../ipcClient';

export interface StoreSettings {
  storeName: string;
  logo?: string | null;
  storeMode: string;
  currency: string;
  vatRate: number;
  configJson?: Record<string, unknown> | null;
}

export interface PrintSettings {
  paperSize: string;
  autoPrint: boolean;
  autoOpenDrawer: boolean;
  headerMessage?: string | null;
  footerMessage?: string | null;
}

export interface DocumentSequence {
  key: string;
  prefix?: string | null;
  current: number;
  padding: number;
}

export const settingsApi = {
  storeGet: () => invoke<StoreSettings>('settings:store:get'),
  storeUpdate: (payload: {
    actorId: string;
    storeName?: string;
    logo?: string | null;
    storeMode?: string;
    currency?: string;
    vatRate?: number;
    configJson?: Record<string, unknown> | null;
  }) => invoke<StoreSettings>('settings:store:update', payload),
  printGet: () => invoke<PrintSettings>('settings:print:get'),
  printUpdate: (payload: {
    actorId?: string;
    paperSize?: string;
    autoPrint?: boolean;
    autoOpenDrawer?: boolean;
    headerMessage?: string | null;
    footerMessage?: string | null;
  }) => invoke<PrintSettings>('settings:print:update', payload),
  sequenceGet: (key: string) => invoke<DocumentSequence | null>('settings:sequence:get', { key }),
  sequenceUpdate: (payload: {
    key: string;
    current?: number;
    prefix?: string | null;
    padding?: number;
    actorId: string;
  }) => invoke<DocumentSequence>('settings:sequence:update', payload),
};
