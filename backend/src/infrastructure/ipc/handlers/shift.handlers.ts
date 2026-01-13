import { getPrismaClient } from '@/config/prisma';
import { 
  PrismaShiftRepository,
} from '@/infrastructure/database';
import { PrismaShiftCashMovementRepository } from '@/infrastructure/database/shift-cash-movement.repository';
import {
  OpenShiftUseCase,
  CloseShiftUseCase,
  GetCurrentShiftUseCase,
  CashInUseCase,
  CashOutUseCase,
} from '@/application/use-cases/shift.use-case';

const prisma = getPrismaClient();
const shiftRepository = new PrismaShiftRepository(prisma);
const shiftCashMovementRepository = new PrismaShiftCashMovementRepository(prisma);

const openShiftUseCase = new OpenShiftUseCase(shiftRepository, shiftCashMovementRepository);
const closeShiftUseCase = new CloseShiftUseCase(shiftRepository, shiftCashMovementRepository);
const getCurrentShiftUseCase = new GetCurrentShiftUseCase(shiftRepository);
const cashInUseCase = new CashInUseCase(shiftCashMovementRepository);
const cashOutUseCase = new CashOutUseCase(shiftCashMovementRepository);

export const shiftIpcHandlers = [
  {
    channel: 'shift:current',
    handler: async () => {
      return await getCurrentShiftUseCase.execute();
    },
  },
  {
    channel: 'shift:open',
    handler: async (_event: any, { openedById, openingBalance }: any) => {
      return await openShiftUseCase.execute(openedById, openingBalance);
    },
  },
  {
    channel: 'shift:close',
    handler: async (_event: any, { shiftId, actualCash, closedById, notes }: any) => {
      return await closeShiftUseCase.execute(shiftId, actualCash, closedById, notes);
    },
  },
  {
    channel: 'shift:cash-in',
    handler: async (_event: any, { shiftId, amount, reason, createdBy }: any) => {
      return await cashInUseCase.execute(shiftId, amount, reason, createdBy);
    },
  },
  {
    channel: 'shift:cash-out',
    handler: async (_event: any, { shiftId, amount, reason, createdBy }: any) => {
      return await cashOutUseCase.execute(shiftId, amount, reason, createdBy);
    },
  },
];


