import { logger } from '@/common/logger';

export type CashDrawerPayload = {
  shiftId: string;
  actorId: string;
  amount: number;
  type: 'IN' | 'OUT';
  reason?: string;
};

export class CashService {
  async openDrawer() {
    logger.info('Opening cash drawer');
    // TODO: Implement actual cash drawer opening via hardware
    return true;
  }

  async cashIn(payload: CashDrawerPayload) {
    logger.info('Cash IN', { payload });
    // This will be handled by shift service
    return { success: true };
  }

  async cashOut(payload: CashDrawerPayload) {
    logger.info('Cash OUT', { payload });
    // This will be handled by shift service
    return { success: true };
  }
}

export const cashService = new CashService();

