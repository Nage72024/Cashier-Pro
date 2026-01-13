import { Prisma } from '@prisma/client';
import { getPrismaClient } from '@/config/prisma';

const prisma = getPrismaClient();

export type DocumentSequenceConfig = {
  key: string;
  prefix?: string | null;
  current: number;
  padding: number;
};

/**
 * Formats a sequence number with prefix and padding
 * Example: prefix="INV", current=1, padding=4 -> "INV-0001"
 */
export const formatSequenceNumber = (
  current: number,
  prefix?: string | null,
  padding: number = 4,
): string => {
  const padded = current.toString().padStart(padding, '0');
  return prefix ? `${prefix}-${padded}` : padded;
};

/**
 * Gets the next sequence number for a document type
 * This function should be called within a transaction to ensure atomicity
 */
export const getNextSequence = async (
  tx: Prisma.TransactionClient | ReturnType<typeof getPrismaClient>,
  key: string,
  prefix?: string | null,
): Promise<string> => {
  // Find or create the sequence record
  const updateData: Prisma.DocumentSequenceUpdateInput = {
    current: { increment: 1 },
  };
  if (prefix !== undefined) {
    updateData.prefix = prefix;
  }
  const sequence = await tx.documentSequence.upsert({
    where: { key },
    update: updateData,
    create: {
      key,
      prefix: prefix ?? null,
      current: 1,
      padding: 4,
    },
  });

  const nextNumber = sequence.current;
  const formatted = formatSequenceNumber(nextNumber, sequence.prefix ?? prefix, sequence.padding);

  return formatted;
};

/**
 * Gets the current sequence value without incrementing
 */
export const getCurrentSequence = async (
  key: string,
): Promise<DocumentSequenceConfig | null> => {
  const sequence = await prisma.documentSequence.findUnique({
    where: { key },
  });

  if (!sequence) {
    return null;
  }

  return {
    key: sequence.key,
    prefix: sequence.prefix,
    current: sequence.current,
    padding: sequence.padding,
  };
};

/**
 * Updates the sequence starting point
 */
export const updateSequence = async (
  key: string,
  config: {
    current?: number;
    prefix?: string | null;
    padding?: number;
  },
): Promise<DocumentSequenceConfig> => {
  const updateData: Prisma.DocumentSequenceUpdateInput = {};
  if (config.current !== undefined) {
    updateData.current = config.current;
  }
  if (config.prefix !== undefined) {
    updateData.prefix = config.prefix;
  }
  if (config.padding !== undefined) {
    updateData.padding = config.padding;
  }
  const sequence = await prisma.documentSequence.upsert({
    where: { key },
    update: updateData,
    create: {
      key,
      prefix: config.prefix ?? null,
      current: config.current ?? 0,
      padding: config.padding ?? 4,
    },
  });

  return {
    key: sequence.key,
    prefix: sequence.prefix,
    current: sequence.current,
    padding: sequence.padding,
  };
};

