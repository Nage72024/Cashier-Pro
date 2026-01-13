import { prisma } from '@/config/prisma';
import { logger } from '@/common/logger';

export type StartShiftPayload = {
  operatorId: string;
  openingBalance: number;
  notes?: string | null;
};

export type CashMovementPayload = {
  shiftId?: string | null;
  operatorId: string;
  amount: number;
  reason?: string | null;
};

export type EndShiftPayload = {
  shiftId?: string | null;
  operatorId: string;
  actualCash: number;
  notes?: string | null;
};

export class ShiftService {
  private async getOpenShift() {
    return prisma.shiftSession.findFirst({
      where: { status: 'OPEN' },
    });
  }

  private async ensureShift(shiftId?: string | null) {
    if (shiftId) {
      const shift = await prisma.shiftSession.findUnique({ where: { id: shiftId } });
      if (!shift) {
        throw new Error('Shift not found');
      }

      return shift;
    }

    const activeShift = await this.getOpenShift();
    if (!activeShift) {
      throw new Error('No open shift, please start a new shift first');
    }

    return activeShift;
  }

  private async buildShiftSummary(shiftId: string) {
    const shift = await prisma.shiftSession.findUnique({
      where: { id: shiftId },
      include: {
        opened_by: {
          select: {
            id: true,
            username: true,
          },
        },
        closed_by: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    if (!shift) {
      throw new Error('Shift not found');
    }

    const [payments, refundPayments, cashMovements, expenses, invoices] = await Promise.all([
      prisma.payment.findMany({ where: { shift_id: shiftId } }),
      prisma.refundPayment.findMany({ where: { refund: { shift_id: shiftId } }, include: { refund: true } }),
      prisma.shiftCashMovement.findMany({ 
        where: { shift_id: shiftId },
        include: {
          shift: {
            include: {
              opened_by: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.expenseEntry.findMany({ where: { shift_id: shiftId } }),
      prisma.invoice.findMany({
        where: { shift_id: shiftId },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
        take: 5,
      }),
    ]);

    const paymentSummary = payments.reduce(
      (acc, payment) => {
        const method = payment.method.toLowerCase();
        const amount = Number(payment.amount);
        acc.total += amount;
        acc.byMethod[method] = (acc.byMethod[method] ?? 0) + amount;
        if (method === 'cash') {
          acc.cash += amount;
        }

        return acc;
      },
      { total: 0, cash: 0, byMethod: {} as Record<string, number> },
    );

    const refundSummary = refundPayments.reduce(
      (acc, payment) => {
        const method = payment.method.toLowerCase();
        const amount = Number(payment.amount);
        acc.total += amount;
        acc.byMethod[method] = (acc.byMethod[method] ?? 0) + amount;
        if (method === 'cash') {
          acc.cash += amount;
        }

        return acc;
      },
      { total: 0, cash: 0, byMethod: {} as Record<string, number> },
    );

    const cashIn = cashMovements
      .filter((movement) => movement.type === 'CASH_IN')
      .reduce((sum, movement) => sum + Number(movement.amount), 0);

    const cashOut = cashMovements
      .filter((movement) => movement.type === 'CASH_OUT')
      .reduce((sum, movement) => sum + Number(movement.amount), 0);

    const expenseTotal = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

    const invoiceCount = await prisma.invoice.count({
      where: { shift_id: shiftId },
    });

    return {
      id: shift.id,
      shiftNumber: shift.shift_number,
      status: shift.status,
      openingBalance: Number(shift.opening_balance),
      expectedCash: Number(shift.expected_cash),
      actualCash: shift.actual_cash != null ? Number(shift.actual_cash) : null,
      openedAt: shift.opened_at,
      closedAt: shift.closed_at,
      openedBy: {
        id: shift.opened_by.id,
        username: shift.opened_by.username,
      },
      closedBy: shift.closed_by
        ? {
            id: shift.closed_by.id,
            username: shift.closed_by.username,
          }
        : null,
      notes: shift.notes,
      totalSales: paymentSummary.total,
      totalExpenses: expenseTotal,
      invoiceCount,
      recentInvoices: invoices.map((invoice) => ({
        id: invoice.id,
        invoiceNumber: invoice.invoice_number,
        total: Number(invoice.total),
        createdAt: invoice.created_at,
        customer: invoice.customer ? {
          id: invoice.customer.id,
          name: invoice.customer.name,
        } : null,
      })),
      cashMovements: cashMovements.map((movement) => ({
        id: movement.id,
        type: movement.type,
        amount: Number(movement.amount),
        reason: movement.reason,
        createdAt: movement.created_at,
        createdBy: {
          id: movement.shift.opened_by.id,
          username: movement.shift.opened_by.username,
        },
      })),
      totals: {
        sales: paymentSummary.total,
        salesByMethod: paymentSummary.byMethod,
        refunds: refundSummary.total,
        refundsByMethod: refundSummary.byMethod,
        cashIn,
        cashOut,
        expenses: expenseTotal,
      },
    };
  }

  async startShift(payload: StartShiftPayload) {
    const existing = await this.getOpenShift();
    if (existing) {
      throw new Error('Another shift is already open');
    }

    let operator = await prisma.user.findUnique({
      where: { id: payload.operatorId },
      select: { id: true, status: true, username: true },
    });

    if (!operator) {
      logger.warn(`User not found by ID: ${payload.operatorId}, attempting to find by username...`);
      
      operator = await prisma.user.findUnique({
        where: { username: payload.operatorId },
        select: { id: true, status: true, username: true },
      });
      
      if (operator) {
        logger.warn(`User found by username instead of ID. Using user ID: ${operator.id}`);
      }
    }

    if (!operator) {
      throw new Error(`Operator user not found. Please ensure you are logged in correctly. Received operatorId: ${payload.operatorId}`);
    }

    if (operator.status !== 'ACTIVE') {
      throw new Error('Operator user is not active');
    }

    const lastShift = await prisma.shiftSession.findFirst({
      orderBy: { shift_number: 'desc' },
    });

    const shift = await prisma.shiftSession.create({
      data: {
        shift_number: (lastShift?.shift_number ?? 0) + 1,
        status: 'OPEN',
        opening_balance: payload.openingBalance,
        expected_cash: payload.openingBalance,
        opened_by_id: payload.operatorId,
        notes: payload.notes ?? null,
      },
    });

    await prisma.shiftCashMovement.create({
      data: {
        shift_id: shift.id,
        type: 'OPENING',
        amount: payload.openingBalance,
        reason: 'Opening balance',
        created_by: payload.operatorId,
      },
    });

    return this.getShiftStatus();
  }

  async cashIn(payload: CashMovementPayload) {
    const shift = await this.ensureShift(payload.shiftId);

    await prisma.$transaction([
      prisma.shiftCashMovement.create({
        data: {
          shift_id: shift.id,
          type: 'CASH_IN',
          amount: payload.amount,
          reason: payload.reason ?? 'Cash in',
          created_by: payload.operatorId,
        },
      }),
      prisma.shiftSession.update({
        where: { id: shift.id },
        data: {
          expected_cash: { increment: payload.amount },
        },
      }),
    ]);

    return this.getShiftStatus();
  }

  async cashOut(payload: CashMovementPayload) {
    const shift = await this.ensureShift(payload.shiftId);

    await prisma.$transaction([
      prisma.shiftCashMovement.create({
        data: {
          shift_id: shift.id,
          type: 'CASH_OUT',
          amount: payload.amount,
          reason: payload.reason ?? 'Cash out',
          created_by: payload.operatorId,
        },
      }),
      prisma.shiftSession.update({
        where: { id: shift.id },
        data: {
          expected_cash: { decrement: payload.amount },
        },
      }),
    ]);

    return this.getShiftStatus();
  }

  async endShift(payload: EndShiftPayload) {
    const shift = await this.ensureShift(payload.shiftId);

    if (shift.status !== 'OPEN') {
      throw new Error('Shift already closed');
    }

    const updatedShift = await prisma.shiftSession.update({
      where: { id: shift.id },
      data: {
        status: 'CLOSED',
        actual_cash: payload.actualCash,
        closed_by_id: payload.operatorId,
        closed_at: new Date(),
        notes: payload.notes ?? shift.notes,
      },
    });

    const summary = await this.buildShiftSummary(updatedShift.id);

    await prisma.shiftReport.create({
      data: {
        shift_id: updatedShift.id,
        summary_json: JSON.stringify(summary),
      },
    });

    return summary;
  }

  async getShiftStatus() {
    const activeShift = await this.getOpenShift();
    if (!activeShift) {
      return null;
    }

    return await this.buildShiftSummary(activeShift.id);
  }

  async listShifts(payload: { page?: number; limit?: number; status?: string }) {
    const page = payload.page ?? 1;
    const limit = payload.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (payload.status) {
      where.status = payload.status;
    }

    const [shifts, total] = await Promise.all([
      prisma.shiftSession.findMany({
        where,
        include: {
          opened_by: {
            select: {
              id: true,
              username: true,
            },
          },
          closed_by: {
            select: {
              id: true,
              username: true,
            },
          },
        },
        orderBy: { opened_at: 'desc' },
        skip,
        take: limit,
      }),
      prisma.shiftSession.count({ where }),
    ]);

    const shiftsWithTotals = await Promise.all(
      shifts.map(async (shift) => {
        const [payments, expenses] = await Promise.all([
          prisma.payment.findMany({
            where: { shift_id: shift.id },
          }),
          prisma.expenseEntry.findMany({
            where: { shift_id: shift.id },
          }),
        ]);

        const totalSales = payments.reduce((sum, p) => sum + Number(p.amount), 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
        const invoiceCount = await prisma.invoice.count({
          where: { shift_id: shift.id },
        });

        return {
          id: shift.id,
          shiftNumber: shift.shift_number,
          status: shift.status,
          openingBalance: Number(shift.opening_balance),
          expectedCash: Number(shift.expected_cash),
          actualCash: shift.actual_cash != null ? Number(shift.actual_cash) : null,
          openedAt: shift.opened_at,
          closedAt: shift.closed_at,
          openedBy: {
            id: shift.opened_by.id,
            username: shift.opened_by.username,
          },
          closedBy: shift.closed_by
            ? {
                id: shift.closed_by.id,
                username: shift.closed_by.username,
              }
            : null,
          notes: shift.notes,
          totalSales,
          totalExpenses,
          invoiceCount,
        };
      }),
    );

    return {
      shifts: shiftsWithTotals,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getShiftReport(shiftId: string) {
    const shift = await prisma.shiftSession.findUnique({
      where: { id: shiftId },
      include: {
        opened_by: {
          select: {
            id: true,
            username: true,
          },
        },
        closed_by: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    if (!shift) {
      throw new Error('Shift not found');
    }

    const [payments, refundPayments, cashMovements, expenses] = await Promise.all([
      prisma.payment.findMany({ where: { shift_id: shiftId } }),
      prisma.refundPayment.findMany({ where: { refund: { shift_id: shiftId } }, include: { refund: true } }),
      prisma.shiftCashMovement.findMany({ where: { shift_id: shiftId } }),
      prisma.expenseEntry.findMany({
        where: { shift_id: shiftId },
        include: {
          category: {
            select: {
              name: true,
            },
          },
        },
      }),
    ]);

    const paymentSummary = payments.reduce(
      (acc, payment) => {
        const method = payment.method.toLowerCase();
        const amount = Number(payment.amount);
        acc.total += amount;
        if (method === 'cash') {
          acc.cash += amount;
        }
        return acc;
      },
      { total: 0, cash: 0 },
    );

    const refundSummary = refundPayments.reduce(
      (acc, payment) => {
        const method = payment.method.toLowerCase();
        const amount = Number(payment.amount);
        acc.total += amount;
        if (method === 'cash') {
          acc.cash += amount;
        }
        return acc;
      },
      { total: 0, cash: 0 },
    );

    const totalCashIn = cashMovements
      .filter((movement) => movement.type === 'CASH_IN')
      .reduce((sum, movement) => sum + Number(movement.amount), 0);

    const totalCashOut = cashMovements
      .filter((movement) => movement.type === 'CASH_OUT')
      .reduce((sum, movement) => sum + Number(movement.amount), 0);

    const netCash =
      Number(shift.opening_balance) + paymentSummary.cash - refundSummary.cash + totalCashIn - totalCashOut;

    return {
      shiftId: shift.id,
      shiftNumber: shift.shift_number,
      openedAt: shift.opened_at,
      closedAt: shift.closed_at,
      openedBy: {
        id: shift.opened_by.id,
        username: shift.opened_by.username,
      },
      openingBalance: Number(shift.opening_balance),
      expectedCash: Number(shift.expected_cash),
      actualCash: shift.actual_cash != null ? Number(shift.actual_cash) : null,
      totalSales: paymentSummary.total,
      totalRefunds: refundSummary.total,
      totalCashIn,
      totalCashOut,
      netCash,
      expenses: expenses.map((expense) => ({
        id: expense.id,
        amount: Number(expense.amount),
        description: expense.description,
        category: expense.category?.name ?? 'غير محدد',
      })),
      cashMovements: cashMovements.map((movement) => ({
        id: movement.id,
        type: movement.type,
        amount: Number(movement.amount),
        reason: movement.reason,
      })),
    };
  }
}

export const shiftService = new ShiftService();

