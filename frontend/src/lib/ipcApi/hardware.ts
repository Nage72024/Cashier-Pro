import { invoke } from '@/lib/ipcClient';

export const hardwareApi = {
  print: (payload: { content: string; copies?: number }) => 
    invoke<{ success: boolean }>('hardware:print', payload),
  
  openCashDrawer: () => 
    invoke<{ success: boolean }>('hardware:open-cash-drawer'),
};

