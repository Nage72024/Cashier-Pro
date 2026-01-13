import { ShiftCashMovementEntity } from '@/core/entities/shift.entity';

export interface IShiftCashMovementRepository {
  create(movement: Partial<ShiftCashMovementEntity>): Promise<ShiftCashMovementEntity>;
  findByShift(shiftId: string): Promise<ShiftCashMovementEntity[]>;
}


