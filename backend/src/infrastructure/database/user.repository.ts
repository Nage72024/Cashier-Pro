import { PrismaClient } from '@prisma/client';
import { IUserRepository } from '@/core/interfaces/user-repository.interface';
import { UserEntity } from '@/core/entities/user.entity';
import { PaginationParams, PaginatedResult } from '@/core/types/common.types';

export class PrismaUserRepository implements IUserRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string): Promise<UserEntity | null> {
    const user = await this.prisma.user.findUnique({
      where: { id, deleted_at: null },
      include: {
        role: true,
      },
    });
    return user as UserEntity | null;
  }

  async findAll(params?: PaginationParams): Promise<PaginatedResult<UserEntity>> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { deleted_at: null },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          role: true,
        },
      }),
      this.prisma.user.count({ where: { deleted_at: null } }),
    ]);

    return {
      data: users as UserEntity[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: Partial<UserEntity>): Promise<UserEntity> {
    const user = await this.prisma.user.create({
      data: data as any,
    });
    return user as UserEntity;
  }

  async update(id: string, data: Partial<UserEntity>): Promise<UserEntity> {
    const user = await this.prisma.user.update({
      where: { id },
      data: data as any,
    });
    return user as UserEntity;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async findByUsername(username: string): Promise<UserEntity | null> {
    const user = await this.prisma.user.findUnique({
      where: { username },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });
    return user as UserEntity | null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    return user as UserEntity | null;
  }

  async findByPinCode(pinCode: string): Promise<UserEntity | null> {
    const user = await this.prisma.user.findUnique({
      where: { pin_code: pinCode, deleted_at: null },
      include: {
        role: true,
      },
    });
    return user as UserEntity | null;
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { last_login_at: new Date() },
    });
  }

  async changePassword(userId: string, newPasswordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { password_hash: newPasswordHash },
    });
  }

  async changePinCode(userId: string, newPinCode: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { pin_code: newPinCode },
    });
  }
}


