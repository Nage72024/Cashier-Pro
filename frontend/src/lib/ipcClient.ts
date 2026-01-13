export type IpcClient = {
  invoke: <T>(channel: string, payload?: unknown) => Promise<T>;
};

declare global {
  interface Window {
    reversoSales?: {
      ipc: IpcClient;
    };
    ipcRenderer: IpcClient;
  }
}

type IpcSuccessResponse<T> = {
  success: true;
  data: T;
};

type IpcErrorResponse = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

type IpcResponse<T> = IpcSuccessResponse<T> | IpcErrorResponse;

const unwrapResponse = <T>(response: IpcResponse<T>): T => {
  if (response.success) {
    return response.data;
  }

  const errorMessage = response.error?.message ?? 'IPC call failed';
  throw new Error(errorMessage);
};

export const invoke = async <T>(channel: string, payload?: unknown): Promise<T> => {
  if (!window.reversoSales?.ipc) {
    throw new Error('IPC bridge is not available. Restart the Electron shell after building the preload script.');
  }

  try {
    const response = await window.reversoSales.ipc.invoke<IpcResponse<T>>(channel, payload);
    return unwrapResponse(response);
  } catch (error) {
    console.error(`IPC call failed for channel "${channel}":`, error);
    throw error;
  }
};

