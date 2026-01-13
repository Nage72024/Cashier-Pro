import { prisma } from '@/config/prisma';
import { Prisma } from '@prisma/client';

export type DateRange = {
  from?: string | null;
  to?: string | null;
};

const parseRange = (range?: DateRange) => {
  const where: { gte?: Date; lte?: Date } = {};
  if (range?.from) where.gte = new Date(range.from);
  if (range?.to) where.lte = new Date(range.to);
  return where;
};

export class ReportsService {
  async sales(range?: DateRange) {
    const createdAt = parseRange(range);

    const [payments, invoices, invoiceItems] = await Promise.all([
      prisma.payment.groupBy({
        by: ['method'],
        _sum: { amount: true },
        where: { created_at: createdAt },
      }),
      prisma.invoice.groupBy({
        by: ['status'],
        _sum: { total: true, tax: true, subtotal: true },
        where: { created_at: createdAt },
      }),
      prisma.invoice.findMany({
        where: { created_at: createdAt, deleted_at: null },
        select: {
          id: true,
          invoice_number: true,
          total: true,
          subtotal: true,
          tax: true,
          status: true,
          created_at: true,
          customer: {
            select: {
              id: true,
              name: true,
            },
          },
          items: {
            select: {
              product: {
                select: {
                  id: true,
                  name: true,
                },
              },
              quantity: true,
              price: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
        take: 500,
      }),
    ]);

    // Group by day
    const dailySales = new Map<string, { date: string; total: number; count: number }>();
    invoiceItems.forEach((invoice) => {
      const date = invoice.created_at.toISOString().split('T')[0];
      if (date) {
        const existing = dailySales.get(date) || { date, total: 0, count: 0 };
        existing.total += Number(invoice.total);
        existing.count += 1;
        dailySales.set(date, existing);
      }
    });

    // Group by month
    const monthlySales = new Map<string, { month: string; total: number; count: number }>();
    invoiceItems.forEach((invoice) => {
      const month = invoice.created_at.toISOString().substring(0, 7); // YYYY-MM
      if (month) {
        const existing = monthlySales.get(month) || { month, total: 0, count: 0 };
        existing.total += Number(invoice.total);
        existing.count += 1;
        monthlySales.set(month, existing);
      }
    });

    return {
      revenueByStatus: invoices.map((invoice) => ({
        status: invoice.status,
        total: Number(invoice._sum.total ?? 0),
        subtotal: Number(invoice._sum.subtotal ?? 0),
        tax: Number(invoice._sum.tax ?? 0),
      })),
      paymentsByMethod: payments.map((payment) => ({
        method: payment.method,
        amount: Number(payment._sum.amount ?? 0),
      })),
      dailySales: Array.from(dailySales.values()).sort((a, b) => a.date.localeCompare(b.date)),
      monthlySales: Array.from(monthlySales.values()).sort((a, b) => a.month.localeCompare(b.month)),
      invoices: invoiceItems.map((invoice) => ({
        id: invoice.id,
        invoiceNumber: invoice.invoice_number,
        total: Number(invoice.total),
        subtotal: Number(invoice.subtotal),
        tax: Number(invoice.tax),
        status: invoice.status,
        customer: invoice.customer
          ? {
              id: invoice.customer.id,
              name: invoice.customer.name,
            }
          : null,
        itemsCount: invoice.items.length,
        totalQuantity: invoice.items.reduce((sum, item) => sum + item.quantity, 0),
        createdAt: invoice.created_at,
      })),
    };
  }

  async profit(range?: DateRange) {
    const invoices = await prisma.invoiceItem.findMany({
      where: { invoice: { created_at: parseRange(range) } },
      select: {
        quantity: true,
        price: true,
        cost: true,
      },
    });

    const summary = invoices.reduce(
      (acc, item) => {
        const revenue = Number(item.price) * item.quantity;
        const cost = Number(item.cost ?? 0) * item.quantity;
        acc.revenue += revenue;
        acc.cost += cost;
        acc.profit += revenue - cost;
        return acc;
      },
      { revenue: 0, cost: 0, profit: 0 },
    );

    return summary;
  }

  async itemMovement(productId: string, range?: DateRange) {
    const movements = await prisma.stockMovement.findMany({
      where: {
        product_id: productId,
        created_at: parseRange(range),
      },
      orderBy: { created_at: 'desc' },
      take: 200,
    });

    return movements.map((movement) => ({
      id: movement.id,
      quantity: movement.quantity,
      type: movement.type,
      refId: movement.ref_id,
      createdAt: movement.created_at,
    }));
  }

  async shifts(range?: DateRange) {
    const shifts = await prisma.shiftSession.findMany({
      where: { opened_at: parseRange(range) },
      include: { cashMovements: true },
      orderBy: { opened_at: 'desc' },
    });

    return shifts.map((shift) => ({
      id: shift.id,
      shiftNumber: shift.shift_number,
      status: shift.status,
      openingBalance: Number(shift.opening_balance),
      expectedCash: Number(shift.expected_cash),
      actualCash: shift.actual_cash != null ? Number(shift.actual_cash) : null,
      openedAt: shift.opened_at,
      closedAt: shift.closed_at,
      cashMovements: shift.cashMovements.map((movement) => ({
        id: movement.id,
        type: movement.type,
        amount: Number(movement.amount),
        reason: movement.reason,
        createdAt: movement.created_at,
      })),
    }));
  }

  async customers(range?: DateRange) {
    const entries = await prisma.customerLedgerEntry.findMany({
      where: { created_at: parseRange(range) },
      include: { customer: { select: { name: true } } },
      orderBy: { created_at: 'desc' },
      take: 200,
    });

    return entries.map((entry) => ({
      id: entry.id,
      customer: entry.customer?.name ?? 'Unknown',
      description: entry.description,
      debit: Number(entry.debit),
      credit: Number(entry.credit),
      balance: Number(entry.balance),
      referenceType: entry.reference_type,
      createdAt: entry.created_at,
    }));
  }

  async suppliers(range?: DateRange) {
    const entries = await prisma.supplierLedgerEntry.findMany({
      where: { created_at: parseRange(range) },
      include: { supplier: { select: { name: true } } },
      orderBy: { created_at: 'desc' },
      take: 200,
    });

    return entries.map((entry) => ({
      id: entry.id,
      supplier: entry.supplier?.name ?? 'Unknown',
      description: entry.description,
      debit: Number(entry.debit),
      credit: Number(entry.credit),
      balance: Number(entry.balance),
      referenceType: entry.reference_type,
      createdAt: entry.created_at,
    }));
  }

  async stock(filter?: {
    locationId?: string | null;
    categoryId?: string | null;
    productId?: string | null;
    minQuantity?: number | null;
    maxQuantity?: number | null;
  }) {
    const where: Prisma.StockLevelWhereInput = {
      deleted_at: null,
    };

    if (filter?.productId) {
      where.product_id = filter.productId;
    }

    if (filter?.categoryId) {
      where.product = {
        category_id: filter.categoryId,
        deleted_at: null,
      };
    }

    const quantityFilter: { gte?: number; lte?: number } = {};
    if (filter?.minQuantity !== null && filter?.minQuantity !== undefined) {
      quantityFilter.gte = filter.minQuantity;
    }
    if (filter?.maxQuantity !== null && filter?.maxQuantity !== undefined) {
      quantityFilter.lte = filter.maxQuantity;
    }
    if (Object.keys(quantityFilter).length > 0) {
      where.quantity = quantityFilter;
    }

    const levels = await prisma.stockLevel.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sell_price: true,
            cost_price: true,
            category_id: true,
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        variant: { select: { color: true, size: true } },
      },
      orderBy: { quantity: 'asc' },
      take: 200,
    });

    return levels.map((level) => ({
      id: level.id,
      productId: level.product_id,
      product: level.product?.name ?? 'Unknown',
      categoryId: level.product?.category_id ?? null,
      categoryName: level.product?.category?.name ?? null,
      variant: level.variant
        ? `${level.variant.color ?? ''} ${level.variant.size ?? ''}`.trim()
        : null,
      quantity: level.quantity,
      minReorderLevel: level.min_reorder_level,
      costValue: level.quantity * Number(level.product?.cost_price ?? 0),
      retailValue: level.quantity * Number(level.product?.sell_price ?? 0),
    }));
  }

  async purchases(range?: DateRange) {
    const createdAt = parseRange(range);

    const purchases = await prisma.purchaseInvoice.findMany({
      where: { created_at: createdAt },
      include: {
        supplier: { select: { id: true, name: true } },
        items: true,
        payments: true,
      },
      orderBy: { created_at: 'desc' },
      take: 500,
    });

    const summary = purchases.reduce(
      (acc, purchase) => {
        acc.totalPurchases += Number(purchase.total);
        acc.totalPaid += purchase.payments.reduce((sum: number, pay: { amount: any }) => sum + Number(pay.amount), 0);
        acc.totalItems += purchase.items.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0);
        return acc;
      },
      { totalPurchases: 0, totalPaid: 0, totalItems: 0 },
    );

    return {
      summary,
      purchases: purchases.map((purchase) => ({
        id: purchase.id,
        invoiceNumber: purchase.invoice_number,
        supplierId: purchase.supplier_id,
        supplierName: purchase.supplier?.name ?? 'Unknown',
        status: purchase.status,
        subtotal: Number(purchase.subtotal),
        tax: Number(purchase.tax),
        total: Number(purchase.total),
        totalPaid: purchase.payments.reduce((sum: number, pay: { amount: any }) => sum + Number(pay.amount), 0),
        itemsCount: purchase.items.length,
        totalQuantity: purchase.items.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0),
        createdAt: purchase.created_at,
      })),
    };
  }

  async topProducts(range?: DateRange, limit: number = 20) {
    const createdAt = parseRange(range);

    const items = await prisma.invoiceItem.findMany({
      where: {
        invoice: {
          created_at: createdAt,
          deleted_at: null,
        },
        deleted_at: null,
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    const productMap = new Map<
      string,
      {
        productId: string;
        productName: string;
        categoryId: string | null;
        categoryName: string | null;
        variantId: string | null;
        variantInfo: string | null;
        totalQuantity: number;
        totalRevenue: number;
        totalCost: number;
        totalProfit: number;
      }
    >();

    items.forEach((item) => {
      const key = `${item.product_id}-${item.variant_id || 'base'}`;
      const existing = productMap.get(key) || {
        productId: item.product_id,
        productName: item.product?.name ?? 'Unknown',
        categoryId: item.product?.category?.id ?? null,
        categoryName: item.product?.category?.name ?? null,
        variantId: item.variant_id,
        variantInfo: item.variant_id ? item.variant_id : null,
        totalQuantity: 0,
        totalRevenue: 0,
        totalCost: 0,
        totalProfit: 0,
      };

      const revenue = Number(item.price) * item.quantity;
      const cost = Number(item.cost ?? 0) * item.quantity;

      existing.totalQuantity += item.quantity;
      existing.totalRevenue += revenue;
      existing.totalCost += cost;
      existing.totalProfit += revenue - cost;

      productMap.set(key, existing);
    });

    return Array.from(productMap.values())
      .sort((a, b) => b.totalQuantity - a.totalQuantity)
      .slice(0, limit);
  }

  async topCustomers(range?: DateRange, limit: number = 20) {
    const createdAt = parseRange(range);

    const invoices = await prisma.invoice.findMany({
      where: {
        created_at: createdAt,
        deleted_at: null,
        customer_id: { not: null },
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    const customerMap = new Map<
      string,
      {
        customerId: string;
        customerName: string;
        phone: string | null;
        totalPurchases: number;
        totalAmount: number;
        invoicesCount: number;
      }
    >();

    invoices.forEach((invoice) => {
      if (!invoice.customer_id || !invoice.customer) return;

      const existing = customerMap.get(invoice.customer_id) || {
        customerId: invoice.customer_id,
        customerName: invoice.customer.name,
        phone: invoice.customer.phone,
        totalPurchases: 0,
        totalAmount: 0,
        invoicesCount: 0,
      };

      existing.totalPurchases += Number(invoice.total);
      existing.totalAmount += Number(invoice.total);
      existing.invoicesCount += 1;

      customerMap.set(invoice.customer_id, existing);
    });

    return Array.from(customerMap.values())
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, limit);
  }

  async topSuppliers(range?: DateRange, limit: number = 20) {
    const createdAt = parseRange(range);

    const purchases = await prisma.purchaseInvoice.findMany({
      where: { created_at: createdAt },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    const supplierMap = new Map<
      string,
      {
        supplierId: string;
        supplierName: string;
        phone: string | null;
        totalPurchases: number;
        totalAmount: number;
        invoicesCount: number;
      }
    >();

    purchases.forEach((purchase) => {
      if (!purchase.supplier) return;

      const existing = supplierMap.get(purchase.supplier_id) || {
        supplierId: purchase.supplier_id,
        supplierName: purchase.supplier.name,
        phone: purchase.supplier.phone,
        totalPurchases: 0,
        totalAmount: 0,
        invoicesCount: 0,
      };

      existing.totalPurchases += Number(purchase.total);
      existing.totalAmount += Number(purchase.total);
      existing.invoicesCount += 1;

      supplierMap.set(purchase.supplier_id, existing);
    });

    return Array.from(supplierMap.values())
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, limit);
  }

  async inventoryMovements(range?: DateRange, productId?: string | null) {
    const where: Prisma.StockMovementWhereInput = {
      created_at: parseRange(range),
    };

    if (productId) {
      where.product_id = productId;
    }

    const movements = await prisma.stockMovement.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        variant: {
          select: {
            color: true,
            size: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: 1000,
    });

    return movements.map((movement) => ({
      id: movement.id,
      productId: movement.product_id,
      productName: movement.product?.name ?? 'Unknown',
      productSku: movement.product?.sku ?? null,
      categoryId: movement.product?.category?.id ?? null,
      categoryName: movement.product?.category?.name ?? null,
      variantId: movement.variant_id,
      variantInfo: movement.variant
        ? `${movement.variant.color ?? ''} ${movement.variant.size ?? ''}`.trim() || null
        : null,
      quantity: movement.quantity,
      type: movement.type,
      refId: movement.ref_id,
      createdAt: movement.created_at,
    }));
  }

  async getDashboardSummary() {
    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const todayEnd = new Date(now.setHours(23, 59, 59, 999));
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const [
      todaySales,
      monthSales,
      todayExpenses,
      monthExpenses,
      stockLevels,
      customersCount,
      suppliersCount,
      recentInvoices,
    ] = await Promise.all([
      // Today's sales
      prisma.invoice.aggregate({
        where: {
          created_at: {
            gte: todayStart,
            lte: todayEnd,
          },
          deleted_at: null,
        },
        _sum: {
          total: true,
        },
        _count: {
          id: true,
        },
      }),
      // Month's sales
      prisma.invoice.aggregate({
        where: {
          created_at: {
            gte: monthStart,
            lte: monthEnd,
          },
          deleted_at: null,
        },
        _sum: {
          total: true,
        },
        _count: {
          id: true,
        },
      }),
      // Today's expenses
      prisma.expenseEntry.aggregate({
        where: {
          paid_at: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
        _sum: {
          amount: true,
        },
        _count: {
          id: true,
        },
      }),
      // Month's expenses
      prisma.expenseEntry.aggregate({
        where: {
          paid_at: {
            gte: monthStart,
            lte: monthEnd,
          },
        },
        _sum: {
          amount: true,
        },
        _count: {
          id: true,
        },
      }),
      // Low stock count - get all stock levels and filter in memory
      prisma.stockLevel.findMany({
        where: {
          deleted_at: null,
          product: {
            deleted_at: null,
          },
        },
        select: {
          quantity: true,
          min_reorder_level: true,
        },
      }),
      // Customers count
      prisma.customer.count({
        where: {
          deleted_at: null,
        },
      }),
      // Suppliers count
      prisma.supplier.count({
        where: {
          deleted_at: null,
        },
      }),
      // Recent invoices
      prisma.invoice.findMany({
        where: {
          deleted_at: null,
        },
        select: {
          id: true,
          invoice_number: true,
          total: true,
          status: true,
          created_at: true,
          customer: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
        take: 10,
      }),
    ]);

    // Calculate low stock count
    const lowStockCount = stockLevels.filter((level) => {
      const quantity = level.quantity;
      const minReorder = level.min_reorder_level;
      return quantity <= 0 || (minReorder > 0 && quantity <= minReorder);
    }).length;

    return {
      sales: {
        today: {
          total: Number(todaySales._sum.total ?? 0),
          count: todaySales._count.id,
        },
        month: {
          total: Number(monthSales._sum.total ?? 0),
          count: monthSales._count.id,
        },
      },
      expenses: {
        today: {
          total: Number(todayExpenses._sum.amount ?? 0),
          count: todayExpenses._count.id,
        },
        month: {
          total: Number(monthExpenses._sum.amount ?? 0),
          count: monthExpenses._count.id,
        },
      },
      inventory: {
        lowStockCount,
      },
      customers: {
        total: customersCount,
      },
      suppliers: {
        total: suppliersCount,
      },
      recentInvoices: recentInvoices.map((invoice) => ({
        id: invoice.id,
        invoiceNumber: invoice.invoice_number,
        total: Number(invoice.total),
        status: invoice.status,
        customer: invoice.customer
          ? {
              id: invoice.customer.id,
              name: invoice.customer.name,
            }
          : null,
        createdAt: invoice.created_at,
      })),
    };
  }
}

export const reportsService = new ReportsService();

