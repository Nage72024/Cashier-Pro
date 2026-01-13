import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  generateKey: (payload: any) => ipcRenderer.invoke('generate-key', payload),
  getAllKeys: () => ipcRenderer.invoke('get-all-keys'),
  searchKeys: (query: string) => ipcRenderer.invoke('search-keys', { query }),
});

