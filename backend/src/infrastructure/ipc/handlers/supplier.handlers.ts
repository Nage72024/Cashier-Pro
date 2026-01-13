import { getPrismaClient } from '@/config/prisma';
import { PrismaSupplierRepository } from '@/infrastructure/database';
import { checkLicenseExpiration } from '@/common/license-check';

const prisma = getPrismaClient();
const supplierRepository = new PrismaSupplierRepository(prisma);

export const supplierIpcHandlers = [
  {
    channel: 'suppliers:list',
    handler: async (_event: any, params?: any) => {
      return await supplierRepository.listSuppliersWithStats();
    },
  },
  {
    channel: 'suppliers:get',
    handler: async (_event: any, { supplierId }: { supplierId: string }) => {
      return await supplierRepository.getSupplierWithStats(supplierId);
    },
  },
  {
    channel: 'suppliers:create',
    handler: async (_event: any, payload: any) => {
      await checkLicenseExpiration();
      const { name, contactInfo, email, phone, taxNumber, address, openingBalance, createdBy } = payload;
      
      // Create supplier
      const supplier = await supplierRepository.create({
        name,
        contact_info: contactInfo || null,
        email: email || null,
        phone: phone || null,
        tax_number: taxNumber || null,
        address: address || null,
      } as any);

      // If opening balance > 0, create ledger entry
      if (openingBalance && openingBalance > 0) {
        await supplierRepository.appendLedgerEntry({
          supplierId: supplier.id,
          description: 'Opening balance',
          debit: openingBalance,
        });
      }

      // Return updated list with stats
      return await supplierRepository.listSuppliersWithStats();
    },
  },
  {
    channel: 'suppliers:update',
    handler: async (_event: any, payload: any) => {
      await checkLicenseExpiration();
      const { id, name, contactInfo, email, phone, taxNumber, address, updatedBy } = payload;
      
      const data: any = {};
      if (name !== undefined) data.name = name;
      if (contactInfo !== undefined) data.contact_info = contactInfo;
      if (email !== undefined) data.email = email;
      if (phone !== undefined) data.phone = phone;
      if (taxNumber !== undefined) data.tax_number = taxNumber;
      if (address !== undefined) data.address = address;

      await supplierRepository.update(id, data);
      
      // Return updated list with stats
      return await supplierRepository.listSuppliersWithStats();
    },
  },
  {
    channel: 'suppliers:delete',
    handler: async (_event: any, { id, deletedBy }: { id: string; deletedBy: string }) => {
      await checkLicenseExpiration();
      const supplier = await supplierRepository.findById(id);
      if (!supplier) {
        throw new Error('Supplier not found');
      }
      await supplierRepository.softDelete(id);
      return supplier;
    },
  },
  {
    channel: 'suppliers:ledger',
    handler: async (_event: any, filter: { supplierId: string; from?: string | null; to?: string | null; limit?: number }) => {
      return await supplierRepository.getLedgerEntries(filter.supplierId, {
        limit: filter.limit,
        from: filter.from ? new Date(filter.from) : null,
        to: filter.to ? new Date(filter.to) : null,
      });
    },
  },
  {
    channel: 'suppliers:purchases',
    handler: async (_event: any, { supplierId, limit }: { supplierId: string; limit?: number }) => {
      return await supplierRepository.getSupplierPurchases(supplierId, limit);
    },
  },
  {
    channel: 'suppliers:pay',
    handler: async (_event: any, payload: {
      supplierId: string;
      amount: number;
      method: string;
      reference?: string | null;
      note?: string | null;
      recordedBy: string;
      shiftId?: string | null;
    }) => {
      await checkLicenseExpiration();
      await supplierRepository.recordPayment({
        supplierId: payload.supplierId,
        amount: payload.amount,
        method: payload.method,
        reference: payload.reference,
        note: payload.note,
      });

      // Return updated supplier with stats
      return await supplierRepository.getSupplierWithStats(payload.supplierId);
    },
  },
];

