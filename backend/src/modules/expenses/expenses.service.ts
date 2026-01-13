import { getPrismaClient } from '@/config/prisma';
import { AppError } from '@/common/app-error';
import type { Prisma } from '@prisma/client';
import { shiftService, type CashMovementPayload } from '@/application/services/shifts.service';

const prisma = getPrismaClient();

export type CreateExpensePayload = {
  categoryId: string;
  amount: number;
  description?: string | null;
  paidAt?: string | null;
  shiftId?: string | null;
  recordedBy?: string | null;
  cashMovement?: {
    operatorId: string;
    reason?: string | null;
  };
};

export type UpdateExpensePayload = {
  id: string;
  categoryId?: string;
  amount?: number;
  description?: string | null;
  paidAt?: string | null;
  shiftId?: string | null;
};

export type DeleteExpensePayload = {
  id: string;
};

export type ExpenseFilter = {
  from?: string | null;
  to?: string | null;
  shiftId?: string | null;
  categoryId?: string | null;
};

const buildDateFilter = (filter?: ExpenseFilter): Prisma.DateTimeFilter | undefined => {
  const result: Prisma.DateTimeFilter = {};
  if (filter?.from) {
    result.gte = new Date(filter.from);
  }
  if (filter?.to) {
    result.lte = new Date(filter.to);
  }

  return Object.keys(result).length ? result : undefined;
};

type ExpenseWithRelations = Prisma.ExpenseEntryGetPayload<{
  include: {
    category: true;
    shift: { select: { shift_number: true; status: true } };
  };
}>;

export class ExpensesService {
  async listCategories() {
    const categories = await prisma.expenseCategory.findMany({
      orderBy: { name: 'asc' },
    });

    return categories;
  }

  async saveCategory(payload: { id?: string; name: string; type?: string; description?: string | null }) {
    if (payload.id) {
      const data: Prisma.ExpenseCategoryUpdateInput = {
        name: payload.name,
        description: payload.description ?? null,
      };

      if (payload.type) {
        data.type = payload.type;
      }

      await prisma.expenseCategory.update({
        where: { id: payload.id },
        data,
      });
    } else {
      await prisma.expenseCategory.create({
        data: {
          name: payload.name,
          type: payload.type ?? 'OPERATING',
          description: payload.description ?? null,
        },
      });
    }

    return this.listCategories();
  }

  async deleteCategory(categoryId: string) {
    const expenseCount = await prisma.expenseEntry.count({
      where: { category_id: categoryId },
    });

    if (expenseCount) {
      throw new AppError('Cannot delete category with existing expenses', {
        code: 'CATEGORY_IN_USE',
        statusCode: 409,
      });
    }

    await prisma.expenseCategory.delete({
      where: { id: categoryId },
    });

    return this.listCategories();
  }

  async listExpenses(filter?: ExpenseFilter) {
    const where: Prisma.ExpenseEntryWhereInput = {};

    const paidAtFilter = buildDateFilter(filter);
    if (paidAtFilter) {
      where.paid_at = paidAtFilter;
    }

    if (filter?.shiftId !== undefined) {
      where.shift_id = filter.shiftId;
    }

    if (filter?.categoryId !== undefined && filter.categoryId !== null) {
      where.category_id = filter.categoryId;
    }

    const expenses = (await prisma.expenseEntry.findMany({
      where,
      include: {
        category: true,
        shift: { select: { shift_number: true, status: true } },
      },
      orderBy: { paid_at: 'desc' },
      take: 200,
    })) as ExpenseWithRelations[];

    return expenses.map((expense) => ({
      id: expense.id,
      amount: Number(expense.amount),
      description: expense.description,
      paidAt: expense.paid_at,
      category: expense.category ? { id: expense.category.id, name: expense.category.name } : null,
      shift: expense.shift
        ? { id: expense.shift_id, number: expense.shift.shift_number, status: expense.shift.status }
        : null,
      recordedBy: expense.recorded_by,
    }));
  }

  private async maybeAdjustShiftCash(
    shiftId: string | null | undefined,
    amount: number,
    cashMovement?: { operatorId: string; reason?: string | null },
  ) {
    if (!shiftId || !cashMovement) {
      return;
    }

    const payload: CashMovementPayload = {
      shiftId,
      operatorId: cashMovement.operatorId,
      amount,
      reason: cashMovement.reason ?? 'Expense',
    };

    await shiftService.cashOut(payload);
  }

  async createExpense(payload: CreateExpensePayload) {
    if (payload.amount <= 0) {
      throw new AppError('Expense amount must be greater than zero', {
        code: 'EXPENSE_INVALID',
        statusCode: 422,
      });
    }

    const expense = await prisma.expenseEntry.create({
      data: {
        category_id: payload.categoryId,
        amount: payload.amount,
        description: payload.description ?? null,
        paid_at: payload.paidAt ? new Date(payload.paidAt) : new Date(),
        shift_id: payload.shiftId ?? null,
        recorded_by: payload.recordedBy ?? null,
      },
    });

    await this.maybeAdjustShiftCash(payload.shiftId ?? null, payload.amount, payload.cashMovement);

    return this.listExpenses();
  }

  async updateExpense(payload: UpdateExpensePayload) {
    const expense = await prisma.expenseEntry.findUnique({ where: { id: payload.id } });
    if (!expense) {
      throw new AppError('Expense entry not found', { code: 'EXPENSE_NOT_FOUND', statusCode: 404 });
    }

    await prisma.expenseEntry.update({
      where: { id: payload.id },
      data: {
        ...(payload.categoryId
          ? {
              category: {
                connect: { id: payload.categoryId },
              },
            }
          : {}),
        ...(payload.amount !== undefined ? { amount: payload.amount } : {}),
        ...(payload.description !== undefined ? { description: payload.description ?? null } : {}),
        ...(payload.paidAt ? { paid_at: new Date(payload.paidAt) } : {}),
        ...(payload.shiftId !== undefined
          ? payload.shiftId
            ? {
                shift: {
                  connect: { id: payload.shiftId },
                },
              }
            : { shift: { disconnect: true } }
          : {}),
      },
    });

    return this.listExpenses();
  }

  async deleteExpense(payload: DeleteExpensePayload) {
    await prisma.expenseEntry.delete({
      where: { id: payload.id },
    });

    return this.listExpenses();
  }
}

export const expensesService = new ExpensesService();

