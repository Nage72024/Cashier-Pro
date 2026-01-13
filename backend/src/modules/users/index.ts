import {
  usersService,
  type AuditFilterPayload,
  type CreateUserPayload,
  type UpdateUserPayload,
  type UpsertRolePayload,
} from './users.service';
import { checkLicenseExpiration } from '@/common/license-check';

interface IpcChannel {
  channel: string;
  handler: (event: any, ...args: any[]) => Promise<any>;
}

export const buildUserHandlers = (): IpcChannel[] => [
  {
    channel: 'users:list',
    handler: async () => usersService.listUsers(),
  },
  {
    channel: 'users:create',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return usersService.createUser(payload as CreateUserPayload);
    },
  },
  {
    channel: 'users:update',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return usersService.updateUser(payload as UpdateUserPayload);
    },
  },
  {
    channel: 'users:delete',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      const { id, deletedBy } = payload as { id: string; deletedBy: string };
      return usersService.deleteUser(id, deletedBy);
    },
  },
  {
    channel: 'roles:list',
    handler: async () => usersService.listRoles(),
  },
  {
    channel: 'roles:upsert',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      return usersService.upsertRole(payload as UpsertRolePayload);
    },
  },
  {
    channel: 'roles:delete',
    handler: async (_event, payload) => {
      await checkLicenseExpiration();
      const { id, deletedBy } = payload as { id: string; deletedBy: string };
      return usersService.deleteRole(id, deletedBy);
    },
  },
  {
    channel: 'permissions:list',
    handler: async () => usersService.listPermissions(),
  },
  {
    channel: 'audit:list',
    handler: async (_event, payload) => usersService.listAuditLogs(payload as AuditFilterPayload),
  },
];

