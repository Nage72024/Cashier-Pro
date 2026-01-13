import { IRepository } from './repository.interface';
import { ShiftSessionEntity, ShiftCashMovementEntity } from '../entities/shift.entity';
import { PaginationParams, PaginatedResult, Decimal } from '../types/common.types';

export interface IShiftRepository extends IRepository<ShiftSessionEntity> {
  findCurrent(): Promise<ShiftSessionEntity | null>;
  findByShiftNumber(shiftNumber: number): Promise<ShiftSessionEntity | null>;
  findByDateRange(from: Date, to: Date, params?: PaginationParams): Promise<PaginatedResult<ShiftSessionEntity>>;
  getNextShiftNumber(): Promise<number>;
  close(shiftId: string, actualCash: Decimal, closedById: string, notes?: string): Promise<ShiftSessionEntity>;
}

export interface IShiftCashMovementRepository {
  create(movement: Partial<ShiftCashMovementEntity>): Promise<ShiftCashMovementEntity>;
  findByShift(shiftId: string): Promise<ShiftCashMovementEntity[]>;
}


