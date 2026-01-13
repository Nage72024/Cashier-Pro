import { IRepository } from './repository.interface';
import { UserEntity, RoleEntity, PermissionEntity } from '../entities/user.entity';
import { PaginationParams, PaginatedResult } from '../types/common.types';

export interface IUserRepository extends IRepository<UserEntity> {
  findByUsername(username: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findByPinCode(pinCode: string): Promise<UserEntity | null>;
  updateLastLogin(userId: string): Promise<void>;
  changePassword(userId: string, newPasswordHash: string): Promise<void>;
  changePinCode(userId: string, newPinCode: string): Promise<void>;
}

export interface IRoleRepository extends IRepository<RoleEntity> {
  findByName(name: string): Promise<RoleEntity | null>;
  getPermissions(roleId: string): Promise<PermissionEntity[]>;
  assignPermission(roleId: string, permissionId: string): Promise<void>;
  removePermission(roleId: string, permissionId: string): Promise<void>;
}

export interface IPermissionRepository {
  findAll(): Promise<PermissionEntity[]>;
  findByKey(key: string): Promise<PermissionEntity | null>;
  findByRole(roleId: string): Promise<PermissionEntity[]>;
}

export interface IAuditLogRepository {
  log(userId: string | null, module: string, action: string, entityId?: string, metadata?: any): Promise<void>;
  findByUser(userId: string, params?: PaginationParams): Promise<any>;
  findByModule(module: string, params?: PaginationParams): Promise<any>;
}


