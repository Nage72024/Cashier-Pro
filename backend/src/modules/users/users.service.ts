import { getPrismaClient } from '@/config/prisma';
import { AppError } from '@/common/app-error';
import { hashPassword } from '@/utils/password';
import { PERMISSION_SEEDS } from '@/common/permission-seed';

const prisma = getPrismaClient();

const serializeRole = (role: {
  id: string;
  name: string;
  description: string | null;
  rolePermissions: Array<{ permission: { key: string; description: string | null } }>;
}) => ({
  id: role.id,
  name: role.name,
  description: role.description,
  permissions: role.rolePermissions.map((assignment) => assignment.permission.key),
});

export type UpsertRolePayload = {
  id?: string;
  name: string;
  description?: string | null;
  permissionKeys: string[];
  updatedBy: string;
};

export type CreateUserPayload = {
  username: string;
  email?: string | null;
  password?: string;
  pinCode?: string | null;
  status?: string;
  roleId: string;
  extraRoleIds?: string[];
  createdBy: string;
};

export type UpdateUserPayload = {
  id: string;
  email?: string | null;
  password?: string;
  pinCode?: string | null;
  status?: string;
  roleId?: string | null;
  extraRoleIds?: string[];
  updatedBy: string;
};

export type AuditFilterPayload = {
  module?: string | null;
  userId?: string | null;
  action?: string | null;
  entityId?: string | null;
  from?: string | null;
  to?: string | null;
  limit?: number;
};

export class UsersService {
  private async ensurePermissionsSeeded() {
    await Promise.all(
      PERMISSION_SEEDS.map((permission) =>
        prisma.permission.upsert({
          where: { key: permission.key },
          update: { description: permission.description },
          create: permission,
        }),
      ),
    );
  }

  async listPermissions() {
    await this.ensurePermissionsSeeded();
    const permissions = await prisma.permission.findMany({
      orderBy: { key: 'asc' },
    });

    return permissions;
  }

  async listRoles() {
    await this.ensurePermissionsSeeded();
    const roles = await prisma.role.findMany({
      where: { deleted_at: null },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return roles;
  }

  async upsertRole(payload: UpsertRolePayload) {
    await this.ensurePermissionsSeeded();
    const permissions = await prisma.permission.findMany({
      where: { key: { in: payload.permissionKeys } },
    });

    if (permissions.length !== payload.permissionKeys.length) {
      throw new AppError('One or more permissions are invalid', {
        code: 'PERMISSION_INVALID',
        statusCode: 400,
      });
    }

    if (payload.id) {
      const roleId = payload.id;
      await prisma.$transaction(async (tx) => {
        await tx.role.update({
          where: { id: roleId },
          data: {
            name: payload.name,
            description: payload.description ?? null,
          },
        });

        await tx.rolePermission.deleteMany({ where: { role_id: roleId } });

        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            role_id: roleId,
            permission_id: permission.id,
          })),
        });
      });

      return this.listRoles();
    }

    await prisma.$transaction(async (tx) => {
      const role = await tx.role.create({
        data: {
          name: payload.name,
          description: payload.description ?? null,
        },
      });

      await tx.rolePermission.createMany({
        data: permissions.map((permission) => ({
          role_id: role.id,
          permission_id: permission.id,
        })),
      });
    });

    return this.listRoles();
  }

  async deleteRole(roleId: string, deletedBy: string) {
    const userCount = await prisma.user.count({
      where: { role_id: roleId, deleted_at: null },
    });

    if (userCount) {
      throw new AppError('Cannot delete role assigned to active users', {
        code: 'ROLE_IN_USE',
        statusCode: 409,
      });
    }

    await prisma.role.update({
      where: { id: roleId },
      data: { deleted_at: new Date() },
    });

    return this.listRoles();
  }

  async listUsers() {
    const users = await prisma.user.findMany({
      where: { deleted_at: null },
      include: {
        role: true,
        roles: { include: { role: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    return users.map((user) => ({
      id: user.id,
      username: user.username,
      email: user.email,
      pinCode: user.pin_code,
      status: user.status,
      role: user.role ? { id: user.role.id, name: user.role.name } : null,
      extraRoles: user.roles.map((assignment) => ({
        id: assignment.role.id,
        name: assignment.role.name,
      })),
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
    }));
  }

  async createUser(payload: CreateUserPayload) {
    if (!payload.password) {
      throw new AppError('Password is required', {
        code: 'PASSWORD_REQUIRED',
        statusCode: 400,
      });
    }

    const passwordHash = await hashPassword(payload.password);
    const pinCodeHash = payload.pinCode ? await hashPassword(payload.pinCode) : null;

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          username: payload.username,
          email: payload.email ?? null,
          password_hash: passwordHash,
          pin_code: pinCodeHash,
          status: payload.status ?? 'ACTIVE',
          role_id: payload.roleId,
        },
      });

      if (payload.extraRoleIds?.length) {
        await tx.userRole.createMany({
          data: payload.extraRoleIds.map((roleId) => ({
            user_id: createdUser.id,
            role_id: roleId,
          })),
        });
      }

      return createdUser;
    });

    await prisma.auditLog.create({
      data: {
        module: 'users',
        action: 'create',
        entity_id: user.id,
        user_id: payload.createdBy,
      },
    });

    return this.listUsers();
  }

  async updateUser(payload: UpdateUserPayload) {
    const data: Record<string, unknown> = {};

    if (payload.email !== undefined) {
      data.email = payload.email;
    }

    if (payload.password) {
      data.password_hash = await hashPassword(payload.password);
    }

    if (payload.pinCode !== undefined) {
      data.pin_code = payload.pinCode ? await hashPassword(payload.pinCode) : null;
    }

    if (payload.status !== undefined) {
      data.status = payload.status;
    }

    if (payload.roleId !== undefined) {
      data.role_id = payload.roleId;
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: payload.id },
        data,
      });

      if (payload.extraRoleIds) {
        await tx.userRole.deleteMany({ where: { user_id: payload.id } });
        await tx.userRole.createMany({
          data: payload.extraRoleIds.map((roleId) => ({ user_id: payload.id, role_id: roleId })),
        });
      }
    });

    await prisma.auditLog.create({
      data: {
        module: 'users',
        action: 'update',
        entity_id: payload.id,
        user_id: payload.updatedBy,
      },
    });

    return this.listUsers();
  }

  async deleteUser(userId: string, deletedBy: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { deleted_at: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        module: 'users',
        action: 'delete',
        entity_id: userId,
        user_id: deletedBy,
      },
    });

    return this.listUsers();
  }

  async updateLastLogin(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { last_login_at: new Date() },
    });
  }

  async listAuditLogs(filter: AuditFilterPayload) {
    const where: any = {};
    
    if (filter.module) {
      where.module = filter.module;
    }
    if (filter.userId) {
      where.user_id = filter.userId;
    }
    if (filter.action) {
      where.action = filter.action;
    }
    if (filter.entityId) {
      where.entity_id = filter.entityId;
    }
    if (filter.from || filter.to) {
      where.created_at = {};
      if (filter.from) {
        where.created_at.gte = new Date(filter.from);
      }
      if (filter.to) {
        where.created_at.lte = new Date(filter.to);
      }
    }

    const logs = await prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { id: true, username: true } },
      },
      orderBy: { created_at: 'desc' },
      take: filter.limit ?? 50,
    });

    return logs.map((log) => ({
      id: log.id,
      module: log.module,
      action: log.action,
      entityId: log.entity_id,
      user: log.user ? { id: log.user.id, username: log.user.username } : null,
      createdAt: log.created_at,
      metadata: log.metadata ? JSON.parse(log.metadata) : null,
    }));
  }
}

export const usersService = new UsersService();

