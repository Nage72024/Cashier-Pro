import { getPrismaClient } from '@/config/prisma';
import { PrismaInvoiceRepository } from '@/infrastructure/database';
import { CreateInvoiceUseCase } from '@/application/use-cases/invoice.use-case';
import { checkLicenseExpiration } from '@/common/license-check';

const prisma = getPrismaClient();
const invoiceRepository = new PrismaInvoiceRepository(prisma);

export const invoiceIpcHandlers = [
  {
    channel: 'invoice:list',
    handler: async (_event: any, params?: any) => {
      return await invoiceRepository.findAll(params);
    },
  },
  {
    channel: 'invoice:get',
    handler: async (_event: any, { id }: { id: string }) => {
      return await invoiceRepository.findById(id);
    },
  },
  {
    channel: 'invoice:create',
    handler: async (_event: any, data: any) => {
      await checkLicenseExpiration();
      return await invoiceRepository.create(data);
    },
  },
  {
    channel: 'invoice:get-by-number',
    handler: async (_event: any, { invoiceNumber }: { invoiceNumber: string }) => {
      return await invoiceRepository.findByInvoiceNumber(invoiceNumber);
    },
  },
  {
    channel: 'invoice:get-by-customer',
    handler: async (_event: any, { customerId, params }: { customerId: string; params?: any }) => {
      return await invoiceRepository.findByCustomer(customerId, params);
    },
  },
  {
    channel: 'invoice:get-by-date-range',
    handler: async (_event: any, { from, to }: { from: Date; to: Date }) => {
      return await invoiceRepository.findByDateRange({ from, to });
    },
  },
];


