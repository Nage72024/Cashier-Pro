import { registerIpcChannels } from './ipc-handler';
import { productIpcHandlers } from './handlers/product.handlers';
import { licenseIpcHandlers } from './handlers/license.handlers';
import { licensingIpcHandlers } from './handlers/licensing.handlers';
import { securityIpcHandlers } from './handlers/security.handlers';
import { authIpcHandlers } from './handlers/auth.handlers';
// import { shiftIpcHandlers } from './handlers/shift.handlers'; // Removed: duplicate with shiftsIpcHandlers
import { customerIpcHandlers } from './handlers/customer.handlers';
import { supplierIpcHandlers } from './handlers/supplier.handlers';
import { invoiceIpcHandlers } from './handlers/invoice.handlers';
import { settingsIpcHandlers } from './handlers/settings.handlers';
import { reportsIpcHandlers } from './handlers/reports.handlers';
import { inventoryIpcHandlers } from './handlers/inventory.handlers';
import { shiftsIpcHandlers } from './handlers/shifts.handlers';
// New modules handlers
import { buildSalesHandlers } from '@/modules/sales';
import { buildCatalogHandlers } from '@/modules/catalog';
import { buildCashHandlers } from '@/modules/cash';
import { buildHardwareHandlers } from '@/modules/hardware';
import { buildLoyaltyHandlers } from '@/modules/loyalty';
import { buildPurchaseHandlers } from '@/modules/purchases';
import { buildUserHandlers } from '@/modules/users';
import { buildExpenseHandlers } from '@/modules/expenses';
import { logger } from '@/common/logger';

export function setupIpc() {
  try {
    logger.info('Setting up IPC handlers...');
    
    // Register existing IPC handlers
    const existingHandlers = [
      ...productIpcHandlers,
      ...licenseIpcHandlers,
      ...licensingIpcHandlers,
      ...securityIpcHandlers,
      ...authIpcHandlers,
      // ...shiftIpcHandlers, // Removed: duplicate with shiftsIpcHandlers
      ...customerIpcHandlers,
      ...supplierIpcHandlers,
      ...invoiceIpcHandlers,
      ...settingsIpcHandlers,
      ...reportsIpcHandlers,
      ...inventoryIpcHandlers,
      ...shiftsIpcHandlers, // This is the correct one
    ];
    
    logger.info(`Loaded ${existingHandlers.length} existing handlers`);

    // Register new module handlers with individual error handling
    const newHandlers: any[] = [];
    
    try {
      logger.debug('Loading sales handlers...');
      newHandlers.push(...buildSalesHandlers());
      logger.debug('Sales handlers loaded');
    } catch (error) {
      logger.error('Failed to load sales handlers', { error });
      throw error;
    }

    try {
      logger.debug('Loading catalog handlers...');
      newHandlers.push(...buildCatalogHandlers());
      logger.debug('Catalog handlers loaded');
    } catch (error) {
      logger.error('Failed to load catalog handlers', { error });
      throw error;
    }

    try {
      logger.debug('Loading cash handlers...');
      newHandlers.push(...buildCashHandlers());
      logger.debug('Cash handlers loaded');
    } catch (error) {
      logger.error('Failed to load cash handlers', { error });
      throw error;
    }

    try {
      logger.debug('Loading hardware handlers...');
      newHandlers.push(...buildHardwareHandlers());
      logger.debug('Hardware handlers loaded');
    } catch (error) {
      logger.error('Failed to load hardware handlers', { error });
      throw error;
    }

    try {
      logger.debug('Loading loyalty handlers...');
      newHandlers.push(...buildLoyaltyHandlers());
      logger.debug('Loyalty handlers loaded');
    } catch (error) {
      logger.error('Failed to load loyalty handlers', { error });
      throw error;
    }

    try {
      logger.debug('Loading purchases handlers...');
      newHandlers.push(...buildPurchaseHandlers());
      logger.debug('Purchases handlers loaded');
    } catch (error) {
      logger.error('Failed to load purchases handlers', { error });
      throw error;
    }

    try {
      logger.debug('Loading users handlers...');
      newHandlers.push(...buildUserHandlers());
      logger.debug('Users handlers loaded');
    } catch (error) {
      logger.error('Failed to load users handlers', { error });
      throw error;
    }

    try {
      logger.debug('Loading expenses handlers...');
      newHandlers.push(...buildExpenseHandlers());
      logger.debug('Expenses handlers loaded');
    } catch (error) {
      logger.error('Failed to load expenses handlers', { error });
      throw error;
    }

    const allHandlers = [...existingHandlers, ...newHandlers];
    logger.info(`Total handlers: ${allHandlers.length} (${existingHandlers.length} existing + ${newHandlers.length} new)`);
    
    registerIpcChannels(allHandlers);
    logger.info('All IPC handlers registered successfully');
  } catch (error) {
    logger.error('Failed to setup IPC', { error });
    if (error instanceof Error) {
      logger.error('IPC setup error details', {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
    }
    throw error;
  }
}

