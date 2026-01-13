import { InvoiceEntity } from '@/core/entities/invoice.entity';
import { IInvoiceRepository } from '@/core/interfaces/invoice-repository.interface';
import { Decimal, InvoiceType, InvoiceStatus } from '@/core/types/common.types';

export class CreateInvoiceUseCase {
  constructor(private invoiceRepository: IInvoiceRepository) {}

  async execute(data: {
    customer_id?: string;
    shift_id?: string;
    store_mode: string;
    type: string;
    items: Array<{
      product_id: string;
      quantity: number;
      price: Decimal;
      discount?: Decimal;
    }>;
    payments: Array<{
      method: string;
      amount: Decimal;
      reference?: string;
    }>;
    general_discount?: Decimal;
  }): Promise<InvoiceEntity> {
    // Calculate totals
    const subtotal = data.items.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0
    );
    
    const generalDiscount = Number(data.general_discount || 0);
    const afterDiscount = subtotal - generalDiscount;
    const tax = afterDiscount * 0.15; // 15% VAT
    const total = afterDiscount + tax;

    // Get next invoice number
    const lastInvoice = await this.invoiceRepository.findAll({ page: 1, limit: 1 });
    const invoiceNumber = `INV-${String(lastInvoice.total + 1).padStart(6, '0')}`;

    // Create invoice
    const invoice = await this.invoiceRepository.create({
      invoice_number: invoiceNumber,
      type: data.type as any,
      status: InvoiceStatus.PAID as any,
      store_mode: data.store_mode as any,
      subtotal: subtotal as any,
      tax: tax as any,
      general_discount: generalDiscount as any,
      total: total as any,
      customer_id: data.customer_id,
      shift_id: data.shift_id,
    });

    return invoice;
  }
}

