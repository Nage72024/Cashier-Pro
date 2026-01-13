import { contextBridge, ipcRenderer } from 'electron';

type InvokeArgs = Parameters<typeof ipcRenderer.invoke>;
type OnListener = (payload: unknown) => void;

const ipcApi = {
  invoke: <T = unknown, P = InvokeArgs[1]>(channel: InvokeArgs[0], payload?: P): Promise<T> =>
    ipcRenderer.invoke(channel, payload),
  on: (channel: string, listener: OnListener): (() => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, data: unknown) => listener(data);
    ipcRenderer.on(channel, subscription);

    return () => {
      ipcRenderer.removeListener(channel, subscription);
    };
  },
};

contextBridge.exposeInMainWorld('reversoSales', {
  ipc: ipcApi,
});


