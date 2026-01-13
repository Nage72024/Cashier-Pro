import { ShiftSessionEntity } from '@/core/entities/shift.entity';
import { IShiftRepository } from '@/core/interfaces/shift-repository.interface';
import { IShiftCashMovementRepository } from '@/core/interfaces/shift-cash-movement-repository.interface';
import { Decimal, ShiftStatus } from '@/core/types/common.types';

export class OpenShiftUseCase {
  constructor(
    private shiftRepository: IShiftRepository,
    private cashMovementRepository: IShiftCashMovementRepository
  ) {}

  async execute(openedById: string, openingBalance: Decimal): Promise<ShiftSessionEntity> {
    const currentShift = await this.shiftRepository.findCurrent();

    if (currentShift) {
      throw new Error('There is already an open shift');
    }

    const shiftNumber = await this.shiftRepository.getNextShiftNumber();

    const shift = await this.shiftRepository.create({
      shift_number: shiftNumber,
      opened_by_id: openedById,
      opening_balance: openingBalance as any,
      expected_cash: openingBalance as any,
      status: ShiftStatus.OPEN as any,
    });

    return shift;
  }
}

export class CloseShiftUseCase {
  constructor(
    private shiftRepository: IShiftRepository,
    private cashMovementRepository: IShiftCashMovementRepository
  ) {}

  async execute(
    shiftId: string,
    actualCash: Decimal,
    closedById: string,
    notes?: string
  ): Promise<ShiftSessionEntity> {
    const shift = await this.shiftRepository.close(shiftId, actualCash, closedById, notes);
    return shift;
  }
}

export class GetCurrentShiftUseCase {
  constructor(private shiftRepository: IShiftRepository) {}

  async execute(): Promise<ShiftSessionEntity | null> {
    return await this.shiftRepository.findCurrent();
  }
}

export class CashInUseCase {
  constructor(private cashMovementRepository: IShiftCashMovementRepository) {}

  async execute(shiftId: string, amount: Decimal, reason: string, createdBy: string) {
    return await this.cashMovementRepository.create({
      shift_id: shiftId,
      type: 'IN' as any,
      amount: amount as any,
      reason,
      created_by: createdBy,
    });
  }
}

export class CashOutUseCase {
  constructor(private cashMovementRepository: IShiftCashMovementRepository) {}

  async execute(shiftId: string, amount: Decimal, reason: string, createdBy: string) {
    return await this.cashMovementRepository.create({
      shift_id: shiftId,
      type: 'OUT' as any,
      amount: amount as any,
      reason,
      created_by: createdBy,
    });
  }
}

