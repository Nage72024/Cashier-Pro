import { invoke } from '../ipcClient';

export interface User {
  id: string;
  username: string;
  email?: string | null;
  pinCode?: string | null;
  status?: string;
  role?: { id: string; name: string } | null;
  roles?: Array<{ role: { id: string; name: string } }>;
  extraRoles?: Array<{ id: string; name: string }>;
  lastLoginAt?: Date | null;
  createdAt?: Date;
}

export interface Role {
  id: string;
  name: string;
  description?: string | null;
  rolePermissions?: Array<{ permission: { id: string; key: string; description?: string | null } }>;
}

export interface Permission {
  id: string;
  key: string;
  description?: string | null;
}

export interface AuditLog {
  id: string;
  user?: { id: string; username: string } | null;
  module: string;
  action: string;
  entityId?: string | null;
  metadata?: string | null;
  createdAt: Date;
}

export const usersApi = {
  list: () => invoke<User[]>('users:list'),
  create: (payload: {
    username: string;
    email?: string | null;
    password?: string;
    pinCode?: string | null;
    status?: string;
    roleId: string;
    extraRoleIds?: string[];
    createdBy: string;
  }) => invoke<User[]>('users:create', payload),
  update: (payload: {
    id: string;
    email?: string | null;
    password?: string;
    pinCode?: string | null;
    status?: string;
    roleId?: string;
    extraRoleIds?: string[];
    updatedBy: string;
  }) => invoke<User[]>('users:update', payload),
  delete: (payload: { id: string; deletedBy: string }) => invoke<User>('users:delete', payload),
  rolesList: () => invoke<Role[]>('roles:list'),
  rolesUpsert: (payload: {
    id?: string;
    name: string;
    description?: string | null;
    permissionKeys: string[];
    updatedBy: string;
  }) => invoke<Role>('roles:upsert', payload),
  rolesDelete: (payload: { id: string; deletedBy: string }) => invoke<Role>('roles:delete', payload),
  permissionsList: () => invoke<Permission[]>('permissions:list'),
  auditLog: (filter?: {
    userId?: string | null;
    module?: string | null;
    action?: string | null;
    entityId?: string | null;
    from?: string | null;
    to?: string | null;
  }) => invoke<AuditLog[]>('audit:list', filter),
};

