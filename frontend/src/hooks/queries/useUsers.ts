import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/ipcApi';

export const useUsers = () => {
  return useQuery({
    queryKey: ['users', 'list'],
    queryFn: () => usersApi.list(),
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersApi.update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useRoles = () => {
  return useQuery({
    queryKey: ['users', 'roles'],
    queryFn: () => usersApi.rolesList(),
  });
};

export const usePermissions = () => {
  return useQuery({
    queryKey: ['users', 'permissions'],
    queryFn: () => usersApi.permissionsList(),
  });
};

export const useUpsertRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersApi.rolesUpsert,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', 'roles'] });
    },
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersApi.rolesDelete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', 'roles'] });
    },
  });
};

export const useAuditLog = (filter?: Parameters<typeof usersApi.auditLog>[0]) => {
  return useQuery({
    queryKey: ['users', 'audit', filter],
    queryFn: () => usersApi.auditLog(filter),
  });
};

