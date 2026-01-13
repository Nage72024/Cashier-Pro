import { shiftService, StartShiftPayload, CashMovementPayload, EndShiftPayload } from '@/application/services/shifts.service';
import { checkLicenseExpiration } from '@/common/license-check';

export const shiftsIpcHandlers = [
  {
    channel: 'shift:start',
    handler: async (_event: any, payload: StartShiftPayload) => {
      await checkLicenseExpiration();
      return shiftService.startShift(payload);
    },
  },
  {
    channel: 'shift:end',
    handler: async (_event: any, payload: EndShiftPayload) => {
      await checkLicenseExpiration();
      return shiftService.endShift(payload);
    },
  },
  {
    channel: 'shift:status',
    handler: async () => {
      return shiftService.getShiftStatus();
    },
  },
  {
    channel: 'shift:cash-in',
    handler: async (_event: any, payload: CashMovementPayload) => {
      await checkLicenseExpiration();
      return shiftService.cashIn(payload);
    },
  },
  {
    channel: 'shift:cash-out',
    handler: async (_event: any, payload: CashMovementPayload) => {
      await checkLicenseExpiration();
      return shiftService.cashOut(payload);
    },
  },
  {
    channel: 'shift:report',
    handler: async (_event: any, payload: { shiftId: string }) => {
      return shiftService.getShiftReport(payload.shiftId);
    },
  },
  {
    channel: 'shift:list',
    handler: async (_event: any, payload?: { page?: number; limit?: number; status?: string }) => {
      return shiftService.listShifts(payload || {});
    },
  },
];

