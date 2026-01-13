import { getPrismaClient } from '@/config/prisma';
import { AppError } from './app-error';

const prisma = getPrismaClient();

export const assertPermission = async (userId: string, permission: string): Promise<void> => {
  if (!userId) {
    throw new AppError('Missing user identifier for permission check', {
      code: 'USER_REQUIRED',
      statusCode: 400,
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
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
      roles: {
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
      },
    },
  });

  if (!user) {
    throw new AppError('User not found for permission check', { code: 'USER_NOT_FOUND', statusCode: 404 });
  }

  const allPermissions = new Set<string>();

  // Add permissions from primary role
  user.role?.rolePermissions.forEach((rp) => allPermissions.add(rp.permission.key));

  // Add permissions from additional roles
  user.roles.forEach((ur) => {
    ur.role.rolePermissions.forEach((rp) => allPermissions.add(rp.permission.key));
  });

  if (!allPermissions.has(permission)) {
    throw new AppError('Permission denied', { code: 'PERMISSION_DENIED', statusCode: 403 });
  }
};

