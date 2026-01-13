import type { IpcMainInvokeEvent } from 'electron';
import { printerService, type PrintJobPayload } from './printer.service';

type IpcHandler = {
  channel: string;
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<any>;
};

export const buildHardwareHandlers = (): IpcHandler[] => [
  {
    channel: 'hardware:print',
    handler: async (_event, payload) => printerService.print(payload as PrintJobPayload),
  },
  {
    channel: 'hardware:open-cash-drawer',
    handler: async () => printerService.openCashDrawer(),
  },
];

