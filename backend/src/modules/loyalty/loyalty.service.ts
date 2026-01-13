import { getPrismaClient } from '@/config/prisma';
import { AppError } from '@/common/app-error';
import { assertPermission } from '@/common/permission';

const prisma = getPrismaClient();

// Default: 1 point per 100 EGP spent
const POINTS_RATE = 0.01;
// Default: 1 point = 0.1 EGP discount
const REDEMPTION_RATE = 0.1;

export type AddPointsPayload = {
  customerId: string;
  invoiceId: string;
  amount: number; // Invoice total amount
  actorId: string;
};

export type RedeemPointsPayload = {
  customerId: string;
  invoiceId: string;
  points: number;
  actorId: string;
};

export type GetBalancePayload = {
  customerId: string;
};

export class LoyaltyService {
  async addPoints(payload: AddPointsPayload) {
    await assertPermission(payload.actorId, 'sales.create_invoice');

    const customer = await prisma.customer.findUnique({
      where: { id: payload.customerId },
    });

    if (!customer) {
      throw new AppError('Customer not found', { code: 'CUSTOMER_NOT_FOUND', statusCode: 404 });
    }

    // Calculate points earned (1% of invoice amount)
    const pointsEarned = Math.floor(payload.amount * POINTS_RATE);

    if (pointsEarned <= 0) {
      return { pointsEarned: 0, newBalance: Number(customer.loyalty_points) };
    }

    return prisma.$transaction(async (tx) => {
      // Update customer points
      const updatedCustomer = await tx.customer.update({
        where: { id: payload.customerId },
        data: {
          loyalty_points: { increment: pointsEarned },
        },
      });

      // Update invoice with points earned
      await tx.invoice.update({
        where: { id: payload.invoiceId },
        data: {
          points_earned: pointsEarned,
        },
      });

      return {
        pointsEarned,
        newBalance: Number(updatedCustomer.loyalty_points),
      };
    });
  }

  async redeemPoints(payload: RedeemPointsPayload) {
    await assertPermission(payload.actorId, 'sales.create_invoice');

    const customer = await prisma.customer.findUnique({
      where: { id: payload.customerId },
    });

    if (!customer) {
      throw new AppError('Customer not found', { code: 'CUSTOMER_NOT_FOUND', statusCode: 404 });
    }

    const currentPoints = Number(customer.loyalty_points);

    if (currentPoints < payload.points) {
      throw new AppError('Insufficient loyalty points', {
        code: 'INSUFFICIENT_POINTS',
        statusCode: 400,
      });
    }

    // Calculate discount amount (1 point = 0.1 EGP)
    const discountAmount = payload.points * REDEMPTION_RATE;

    return prisma.$transaction(async (tx) => {
      // Deduct points from customer
      const updatedCustomer = await tx.customer.update({
        where: { id: payload.customerId },
        data: {
          loyalty_points: { decrement: payload.points },
        },
      });

      // Update invoice with points redeemed
      const invoice = await tx.invoice.findUnique({
        where: { id: payload.invoiceId },
      });

      if (invoice) {
        await tx.invoice.update({
          where: { id: payload.invoiceId },
          data: {
            points_redeemed: { increment: payload.points },
            subtotal: { decrement: discountAmount },
            total: { decrement: discountAmount },
          },
        });
      }

      return {
        pointsRedeemed: payload.points,
        discountAmount,
        newBalance: Number(updatedCustomer.loyalty_points),
      };
    });
  }

  async getBalance(payload: GetBalancePayload) {
    const customer = await prisma.customer.findUnique({
      where: { id: payload.customerId },
      select: { id: true, name: true, loyalty_points: true },
    });

    if (!customer) {
      throw new AppError('Customer not found', { code: 'CUSTOMER_NOT_FOUND', statusCode: 404 });
    }

    return {
      customerId: customer.id,
      customerName: customer.name,
      balance: Number(customer.loyalty_points),
      redemptionValue: Number(customer.loyalty_points) * REDEMPTION_RATE,
    };
  }
}

export const loyaltyService = new LoyaltyService();

