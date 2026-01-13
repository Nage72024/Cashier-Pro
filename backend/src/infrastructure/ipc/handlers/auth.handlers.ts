import jwt from 'jsonwebtoken';
import { getPrismaClient } from '@/config/prisma';
import { env } from '@/config/env';
import { 
  PrismaUserRepository,
} from '@/infrastructure/database';
import {
  AuthenticateUserUseCase,
  ValidatePinUseCase,
} from '@/application/use-cases/auth.use-case';

const prisma = getPrismaClient();
const userRepository = new PrismaUserRepository(prisma);

const authenticateUserUseCase = new AuthenticateUserUseCase(userRepository);
const validatePinUseCase = new ValidatePinUseCase(userRepository);

export const authIpcHandlers = [
  {
    channel: 'auth:login',
    handler: async (_event: any, { username, password }: { username: string; password: string }) => {
      const user = await authenticateUserUseCase.execute(username, password);
      
      // Get user with role and permissions
      const userWithRole = await prisma.user.findUnique({
        where: { id: user.id },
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

      if (!userWithRole) {
        throw new Error('User not found');
      }

      // Generate JWT token
      const token = jwt.sign(
        {
          sub: user.id,
          role: userWithRole.role?.name ?? 'cashier',
        },
        env.JWT_SECRET,
        {
          expiresIn: '12h',
        },
      );

      // Collect permissions from RolePermission relations
      const permissions = new Set<string>();
      userWithRole.role?.rolePermissions.forEach((rp) => permissions.add(rp.permission.key));
      userWithRole.roles.forEach((ur) => {
        ur.role.rolePermissions.forEach((rp) => permissions.add(rp.permission.key));
      });

      return {
        token,
        user: {
          id: user.id,
          username: user.username,
          role: userWithRole.role?.name ?? 'cashier',
          permissions: Array.from(permissions),
        },
      };
    },
  },
  {
    channel: 'auth:validate-pin',
    handler: async (_event: any, { pin }: { pin: string }) => {
      const user = await validatePinUseCase.execute(pin);
      
      // Get user with role and permissions
      const userWithRole = await prisma.user.findUnique({
        where: { id: user.id },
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

      if (!userWithRole) {
        throw new Error('User not found');
      }

      // Generate JWT token
      const token = jwt.sign(
        {
          sub: user.id,
          role: userWithRole.role?.name ?? 'cashier',
        },
        env.JWT_SECRET,
        {
          expiresIn: '12h',
        },
      );

      // Collect permissions from RolePermission relations
      const permissions = new Set<string>();
      userWithRole.role?.rolePermissions.forEach((rp) => permissions.add(rp.permission.key));
      userWithRole.roles.forEach((ur) => {
        ur.role.rolePermissions.forEach((rp) => permissions.add(rp.permission.key));
      });

      return {
        token,
        user: {
          id: user.id,
          username: user.username,
          role: userWithRole.role?.name ?? 'cashier',
          permissions: Array.from(permissions),
        },
      };
    },
  },
];


