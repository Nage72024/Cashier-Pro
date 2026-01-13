import { invoke as invokeIpc } from '@/lib/ipcClient';

const invoke = <T = any>(channel: string, ...args: any[]): Promise<T> => {
  // Convert args array to single payload object if provided
  const payload = args.length > 0 ? args[0] : undefined;
  return invokeIpc<T>(channel, payload);
};

export const cashApi = {
  openDrawer: (actorId?: string) => 
    invoke<boolean>('cash:open-drawer', { actorId }),
  
  cashIn: (payload: {
    shiftId: string;
    actorId: string;
    amount: number;
    reason?: string;
  }) => invoke<{ success: boolean }>('cash:cash-in', payload),
  
  cashOut: (payload: {
    shiftId: string;
    actorId: string;
    amount: number;
    reason?: string;
  }) => invoke<{ success: boolean }>('cash:cash-out', payload),
};

