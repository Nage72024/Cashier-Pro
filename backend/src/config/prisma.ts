import { PrismaClient } from '@prisma/client';
import { env } from './env';

// Singleton pattern for Prisma Client
let prisma: PrismaClient;

export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      log: env.DEBUG ? ['query', 'info', 'warn', 'error'] : ['warn', 'error'],
      datasources: {
        db: {
          url: env.DATABASE_URL,
        },
      },
    });
  }
  return prisma;
}

export async function disconnectPrisma() {
  if (prisma) {
    await prisma.$disconnect();
  }
}

export { prisma };
export default getPrismaClient;


