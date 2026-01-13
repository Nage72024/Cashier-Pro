import { PrismaClient } from '@prisma/client';
import { IShiftRepository } from '@/core/interfaces/shift-repository.interface';
import { ShiftSessionEntity } from '@/core/entities/shift.entity';
import { PaginationParams, PaginatedResult, Decimal } from '@/core/types/common.types';

export class PrismaShiftRepository implements IShiftRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string): Promise<ShiftSessionEntity | null> {
    const shift = await this.prisma.shiftSession.findUnique({
      where: { id },
      include: {
        opened_by: true,
        closed_by: true,
        cashMovements: true,
      },
    });
    return shift as ShiftSessionEntity | null;
  }

  async findAll(params?: PaginationParams): Promise<PaginatedResult<ShiftSessionEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [shifts, total] = await Promise.all([
      this.prisma.shiftSession.findMany({
        skip,
        take: limit,
        orderBy: { opened_at: 'desc' },
        include: {
          opened_by: true,
          closed_by: true,
        },
      }),
      this.prisma.shiftSession.count(),
    ]);

    return {
      data: shifts as any as ShiftSessionEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: Partial<ShiftSessionEntity>): Promise<ShiftSessionEntity> {
    const shift = await this.prisma.shiftSession.create({
      data: data as any,
    });
    return shift as any as ShiftSessionEntity;
  }

  async update(id: string, data: Partial<ShiftSessionEntity>): Promise<ShiftSessionEntity> {
    const shift = await this.prisma.shiftSession.update({
      where: { id },
      data: data as any,
    });
    return shift as any as ShiftSessionEntity;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.shiftSession.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    // ShiftSession doesn't have soft delete
    throw new Error('Soft delete not supported for shifts');
  }

  async findCurrent(): Promise<ShiftSessionEntity | null> {
    const shift = await this.prisma.shiftSession.findFirst({
      where: { status: 'OPEN' },
      orderBy: { opened_at: 'desc' },
    });
    return shift as ShiftSessionEntity | null;
  }

  async findByShiftNumber(shiftNumber: number): Promise<ShiftSessionEntity | null> {
    const shift = await this.prisma.shiftSession.findUnique({
      where: { shift_number: shiftNumber },
    });
    return shift as ShiftSessionEntity | null;
  }

  async findByDateRange(from: Date, to: Date, params?: PaginationParams): Promise<PaginatedResult<ShiftSessionEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [shifts, total] = await Promise.all([
      this.prisma.shiftSession.findMany({
        where: {
          opened_at: {
            gte: from,
            lte: to,
          },
        },
        skip,
        take: limit,
        orderBy: { opened_at: 'desc' },
      }),
      this.prisma.shiftSession.count({
        where: {
          opened_at: {
            gte: from,
            lte: to,
          },
        },
      }),
    ]);

    return {
      data: shifts as any as ShiftSessionEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getNextShiftNumber(): Promise<number> {
    const lastShift = await this.prisma.shiftSession.findFirst({
      orderBy: { shift_number: 'desc' },
    });

    return (lastShift?.shift_number || 0) + 1;
  }

  async close(shiftId: string, actualCash: Decimal, closedById: string, notes?: string): Promise<ShiftSessionEntity> {
    const shift = await this.prisma.shiftSession.update({
      where: { id: shiftId },
      data: {
        status: 'CLOSED',
        actual_cash: actualCash,
        closed_by_id: closedById,
        closed_at: new Date(),
        notes,
      },
    });
    return shift as any as ShiftSessionEntity;
  }
}


