import { UserStatus } from '../types/common.types';

export interface UserEntity {
  id: string;
  username: string;
  email?: string | null;
  password_hash: string;
  pin_code?: string | null;
  status: UserStatus;
  role_id?: string | null;
  last_login_at?: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface RoleEntity {
  id: string;
  name: string;
  description?: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface PermissionEntity {
  id: string;
  key: string;
  description?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface AuditLogEntity {
  id: string;
  user_id?: string | null;
  module: string;
  action: string;
  entity_id?: string | null;
  metadata?: string | null;
  created_at: Date;
}


