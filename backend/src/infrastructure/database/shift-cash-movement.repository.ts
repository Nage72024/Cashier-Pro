import { PrismaClient } from '@prisma/client';
import { IShiftCashMovementRepository } from '@/core/interfaces/shift-repository.interface';
import { ShiftCashMovementEntity } from '@/core/entities/shift.entity';

export class PrismaShiftCashMovementRepository implements IShiftCashMovementRepository {
  constructor(private prisma: PrismaClient) {}

  async create(movement: Partial<ShiftCashMovementEntity>): Promise<ShiftCashMovementEntity> {
    const cashMovement = await this.prisma.shiftCashMovement.create({
      data: movement as any,
    });
    return cashMovement as any as ShiftCashMovementEntity;
  }

  async findByShift(shiftId: string): Promise<ShiftCashMovementEntity[]> {
    const movements = await this.prisma.shiftCashMovement.findMany({
      where: { shift_id: shiftId },
      orderBy: { created_at: 'asc' },
    });
    return movements as any as ShiftCashMovementEntity[];
  }
}


