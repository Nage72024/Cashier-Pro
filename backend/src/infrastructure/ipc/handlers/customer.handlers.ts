import { getPrismaClient } from '@/config/prisma';
import { PrismaCustomerRepository } from '@/infrastructure/database';
import { checkLicenseExpiration } from '@/common/license-check';

const prisma = getPrismaClient();
const customerRepository = new PrismaCustomerRepository(prisma);

export const customerIpcHandlers = [
  {
    channel: 'customers:list',
    handler: async (_event: any, params?: any) => {
      return await customerRepository.listCustomersWithStats();
    },
  },
  {
    channel: 'customers:get',
    handler: async (_event: any, { customerId }: { customerId: string }) => {
      return await customerRepository.getCustomerWithStats(customerId);
    },
  },
  {
    channel: 'customers:create',
    handler: async (_event: any, payload: any) => {
      await checkLicenseExpiration();
      const { name, phone, email, address, openingBalance, creditLimit, password, createdBy } = payload;
      
      // Create customer
      const customer = await customerRepository.create({
        name,
        phone: phone || null,
        email: email || null,
        address: address || null,
        opening_balance: openingBalance ?? 0,
        credit_limit: creditLimit ?? 0,
        loyalty_points: 0,
      } as any);

      // If opening balance > 0, create ledger entry
      if (openingBalance && openingBalance > 0) {
        await customerRepository.appendLedgerEntry({
          customerId: customer.id,
          description: 'Opening balance',
          debit: openingBalance,
        });
      }

      // Return updated list with stats
      return await customerRepository.listCustomersWithStats();
    },
  },
  {
    channel: 'customers:update',
    handler: async (_event: any, payload: any) => {
      await checkLicenseExpiration();
      const { id, name, phone, email, address, creditLimit, updatedBy } = payload;
      
      const data: any = {};
      if (name !== undefined) data.name = name;
      if (phone !== undefined) data.phone = phone;
      if (email !== undefined) data.email = email;
      if (address !== undefined) data.address = address;
      if (creditLimit !== undefined) data.credit_limit = creditLimit;

      await customerRepository.update(id, data);
      
      // Return updated list with stats
      return await customerRepository.listCustomersWithStats();
    },
  },
  {
    channel: 'customers:delete',
    handler: async (_event: any, { id, deletedBy }: { id: string; deletedBy: string }) => {
      await checkLicenseExpiration();
      const customer = await customerRepository.findById(id);
      if (!customer) {
        throw new Error('Customer not found');
      }
      await customerRepository.softDelete(id);
      return customer;
    },
  },
  {
    channel: 'customers:ledger',
    handler: async (_event: any, filter: { customerId: string; from?: string | null; to?: string | null; limit?: number }) => {
      return await customerRepository.getLedgerEntries(filter.customerId, {
        limit: filter.limit,
        from: filter.from ? new Date(filter.from) : null,
        to: filter.to ? new Date(filter.to) : null,
      });
    },
  },
  {
    channel: 'customers:invoices',
    handler: async (_event: any, { customerId, limit }: { customerId: string; limit?: number }) => {
      return await customerRepository.getCustomerInvoices(customerId, limit);
    },
  },
  {
    channel: 'customers:payments',
    handler: async (_event: any, { customerId, limit }: { customerId: string; limit?: number }) => {
      return await customerRepository.getCustomerPayments(customerId, limit);
    },
  },
  {
    channel: 'customers:pay',
    handler: async (_event: any, payload: {
      customerId: string;
      amount: number;
      method: string;
      reference?: string | null;
      note?: string | null;
      recordedBy: string;
      shiftId?: string | null;
    }) => {
      await checkLicenseExpiration();
      await customerRepository.recordPayment({
        customerId: payload.customerId,
        amount: payload.amount,
        method: payload.method,
        reference: payload.reference,
        note: payload.note,
      });

      // Return updated customer with stats
      return await customerRepository.getCustomerWithStats(payload.customerId);
    },
  },
  {
    channel: 'customer:search',
    handler: async (_event: any, { term, params }: { term: string; params?: any }) => {
      return await customerRepository.search(term, params);
    },
  },
];


