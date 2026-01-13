import { logger } from '@/common/logger';

export type PrintJobPayload = {
  content: string;
  copies?: number;
};

export class PrinterService {
  async print(payload: PrintJobPayload) {
    logger.info('Printing receipt', { contentLength: payload.content.length });
    // TODO: Implement actual printing via hardware
    return { success: true };
  }

  async openCashDrawer() {
    logger.info('Opening cash drawer');
    // TODO: Implement actual cash drawer opening
    return { success: true };
  }
}

export const printerService = new PrinterService();

