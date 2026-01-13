import type { Invoice } from '@/lib/ipcApi/sales';

export interface ReceiptSettings {
  headerMessage?: string;
  footerMessage?: string;
  paperSize?: 'thermal' | 'a4';
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyTaxNumber?: string;
  showLogo?: boolean;
  logoUrl?: string;
}

export function generateReceiptContent(invoice: Invoice, settings?: ReceiptSettings): string {
  const header = settings?.headerMessage || 'شكراً لزيارتك';
  const footer = settings?.footerMessage || 'نتمنى لك يوماً سعيداً';
  const isThermal = settings?.paperSize === 'thermal';
  const companyName = settings?.companyName || 'Cashier Pro';
  const companyAddress = settings?.companyAddress || '';
  const companyPhone = settings?.companyPhone || '';
  const companyTaxNumber = settings?.companyTaxNumber || '';

  let content = '';

  if (isThermal) {
    // قالب حراري محسّن (ESC/POS)
    const width = 32;
    const separator = '='.repeat(width);
    const dashedLine = '-'.repeat(width);
    
    content = `
${centerText(companyName, width)}
${companyAddress ? centerText(companyAddress, width) : ''}
${companyPhone ? centerText(`هاتف: ${companyPhone}`, width) : ''}
${companyTaxNumber ? centerText(`الرقم الضريبي: ${companyTaxNumber}`, width) : ''}
${separator}
${centerText('فاتورة بيع', width)}
${separator}

رقم الفاتورة: ${invoice.invoiceNumber || invoice.id}
التاريخ: ${formatDate(invoice.createdAt)}
${invoice.customer ? `العميل: ${invoice.customer.name}` : 'عميل: عابر'}
${invoice.customer?.phone ? `الهاتف: ${invoice.customer.phone}` : ''}

${dashedLine}
${padRight('الصنف', 20)}${padLeft('الكمية', 6)}${padLeft('السعر', 6)}
${dashedLine}
${invoice.items?.map((item) => {
  const itemName = truncate(item.product.name, 20);
  const qty = item.quantity.toString();
  const price = (item.quantity * item.price).toFixed(2);
  let itemLine = `${padRight(itemName, 20)}${padLeft(qty, 6)}${padLeft(price, 6)}`;
  
  // Add modifiers if any
  if (item.modifiers && item.modifiers.length > 0) {
    itemLine += '\n  + ' + item.modifiers.map(m => m.name).join(', ');
  }
  
  return itemLine;
}).join('\n')}
${dashedLine}

${padRight('المجموع الفرعي:', 20)}${padLeft((invoice.subtotal?.toFixed(2) || '0.00') + ' EGP', 12)}
${invoice.subtotal && invoice.total && invoice.subtotal !== invoice.total + (invoice.tax || 0) ? `${padRight('الخصم:', 20)}${padLeft('-' + ((invoice.subtotal - invoice.total + (invoice.tax || 0)).toFixed(2)) + ' EGP', 12)}` : ''}
${invoice.tax && invoice.tax > 0 ? `${padRight('الضريبة:', 20)}${padLeft((invoice.tax.toFixed(2)) + ' EGP', 12)}` : ''}
${separator}
${padRight('الإجمالي:', 20)}${padLeft((invoice.total?.toFixed(2) || '0.00') + ' EGP', 12)}
${separator}

${invoice.payments && invoice.payments.length > 0 ? 'طرق الدفع:\n' + invoice.payments.map((p) => `${padRight(getPaymentMethodLabel(p.method), 20)}${padLeft(p.amount.toFixed(2) + ' EGP', 12)}`).join('\n') : ''}

${invoice.pointsEarned > 0 ? `\nنقاط مكتسبة: ${invoice.pointsEarned}` : ''}
${invoice.pointsRedeemed > 0 ? `نقاط مستخدمة: ${invoice.pointsRedeemed}` : ''}

${separator}
${centerText(footer, width)}
${centerText(header, width)}
${separator}
`.trim();
  } else {
    // قالب A4 محسّن (HTML)
    content = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>فاتورة ${invoice.invoiceNumber || invoice.id}</title>
  <style>
    @media print {
      body { margin: 0; }
      .no-print { display: none; }
    }
    
    body { 
      font-family: 'Arial', sans-serif; 
      padding: 40px;
      max-width: 210mm;
      margin: 0 auto;
      background: #f5f5f5;
    }
    
    .invoice {
      background: white;
      padding: 40px;
      box-shadow: 0 0 10px rgba(0,0,0,0.1);
    }
    
    .header { 
      text-align: center; 
      margin-bottom: 30px;
      border-bottom: 3px solid #333;
      padding-bottom: 20px;
    }
    
    .header h1 {
      margin: 0;
      font-size: 32px;
      color: #333;
    }
    
    .header .company-info {
      margin-top: 10px;
      font-size: 14px;
      color: #666;
    }
    
    .invoice-details {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 30px;
    }
    
    .info-section {
      background: #f9f9f9;
      padding: 15px;
      border-radius: 5px;
    }
    
    .info-section h3 {
      margin: 0 0 10px 0;
      font-size: 16px;
      color: #333;
      border-bottom: 2px solid #ddd;
      padding-bottom: 5px;
    }
    
    .info-section p {
      margin: 5px 0;
      font-size: 14px;
    }
    
    table { 
      width: 100%; 
      border-collapse: collapse; 
      margin: 20px 0;
    }
    
    th, td { 
      border: 1px solid #ddd; 
      padding: 12px 8px; 
      text-align: right;
    }
    
    th { 
      background-color: #333;
      color: white;
      font-weight: bold;
    }
    
    tbody tr:nth-child(even) {
      background-color: #f9f9f9;
    }
    
    .totals {
      margin-top: 20px;
      text-align: left;
    }
    
    .totals table {
      width: 300px;
      margin-left: auto;
      margin-right: 0;
    }
    
    .totals td {
      border: none;
      padding: 8px;
    }
    
    .totals .total-row {
      border-top: 2px solid #333;
      font-weight: bold;
      font-size: 18px;
    }
    
    .footer { 
      text-align: center; 
      margin-top: 40px;
      padding-top: 20px;
      border-top: 2px solid #ddd;
      color: #666;
      font-size: 14px;
    }
    
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: bold;
    }
    
    .badge-paid {
      background: #d4edda;
      color: #155724;
    }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      ${settings?.showLogo && settings?.logoUrl ? `<img src="${settings.logoUrl}" alt="Logo" style="max-height: 80px; margin-bottom: 10px;">` : ''}
      <h1>${companyName}</h1>
      <div class="company-info">
        ${companyAddress ? `<div>${companyAddress}</div>` : ''}
        ${companyPhone ? `<div>هاتف: ${companyPhone}</div>` : ''}
        ${companyTaxNumber ? `<div>الرقم الضريبي: ${companyTaxNumber}</div>` : ''}
      </div>
    </div>
    
    <div class="invoice-details">
      <div class="info-section">
        <h3>معلومات الفاتورة</h3>
        <p><strong>رقم الفاتورة:</strong> ${invoice.invoiceNumber || invoice.id}</p>
        <p><strong>التاريخ:</strong> ${formatDate(invoice.createdAt, true)}</p>
        <p><strong>النوع:</strong> ${invoice.type}</p>
        <p><strong>الحالة:</strong> <span class="badge badge-paid">${getStatusLabel(invoice.status)}</span></p>
      </div>
      
      <div class="info-section">
        <h3>معلومات العميل</h3>
        ${invoice.customer ? `
          <p><strong>الاسم:</strong> ${invoice.customer.name}</p>
          ${invoice.customer.phone ? `<p><strong>الهاتف:</strong> ${invoice.customer.phone}</p>` : ''}
          ${invoice.customer.email ? `<p><strong>البريد:</strong> ${invoice.customer.email}</p>` : ''}
          ${invoice.customer.address ? `<p><strong>العنوان:</strong> ${invoice.customer.address}</p>` : ''}
        ` : '<p>عميل عابر</p>'}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 50px;">#</th>
          <th>المنتج</th>
          <th style="width: 80px;">الكمية</th>
          <th style="width: 100px;">السعر</th>
          <th style="width: 120px;">الإجمالي</th>
        </tr>
      </thead>
      <tbody>
        ${invoice.items?.map((item, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td>
              ${item.product.name}
              ${item.product.sku ? `<br><small style="color: #666;">SKU: ${item.product.sku}</small>` : ''}
              ${item.modifiers && item.modifiers.length > 0 ? `<br><small style="color: #666;">إضافات: ${item.modifiers.map(m => m.name).join(', ')}</small>` : ''}
            </td>
            <td>${item.quantity}</td>
            <td>${item.price.toFixed(2)} EGP</td>
            <td><strong>${(item.quantity * item.price).toFixed(2)} EGP</strong></td>
          </tr>
        `).join('') || ''}
      </tbody>
    </table>

    <div class="totals">
      <table>
        <tr>
          <td>المجموع الفرعي:</td>
          <td style="text-align: left;"><strong>${invoice.subtotal?.toFixed(2) || '0.00'} EGP</strong></td>
        </tr>
        ${invoice.subtotal && invoice.total && invoice.subtotal !== invoice.total + (invoice.tax || 0) ? `
        <tr>
          <td>الخصم:</td>
          <td style="text-align: left; color: #dc3545;"><strong>-${((invoice.subtotal - invoice.total + (invoice.tax || 0)).toFixed(2))} EGP</strong></td>
        </tr>
        ` : ''}
        ${invoice.tax && invoice.tax > 0 ? `
        <tr>
          <td>الضريبة:</td>
          <td style="text-align: left;"><strong>${invoice.tax.toFixed(2)} EGP</strong></td>
        </tr>
        ` : ''}
        <tr class="total-row">
          <td>الإجمالي:</td>
          <td style="text-align: left;"><strong>${invoice.total?.toFixed(2) || '0.00'} EGP</strong></td>
        </tr>
      </table>
    </div>

    ${invoice.payments && invoice.payments.length > 0 ? `
      <div class="info-section" style="margin-top: 20px;">
        <h3>طرق الدفع</h3>
        ${invoice.payments.map((p) => `<p><strong>${getPaymentMethodLabel(p.method)}:</strong> ${p.amount.toFixed(2)} EGP</p>`).join('')}
      </div>
    ` : ''}

    ${invoice.pointsEarned > 0 || invoice.pointsRedeemed > 0 ? `
      <div class="info-section" style="margin-top: 20px;">
        <h3>نقاط الولاء</h3>
        ${invoice.pointsEarned > 0 ? `<p><strong>نقاط مكتسبة:</strong> ${invoice.pointsEarned}</p>` : ''}
        ${invoice.pointsRedeemed > 0 ? `<p><strong>نقاط مستخدمة:</strong> ${invoice.pointsRedeemed}</p>` : ''}
      </div>
    ` : ''}

    <div class="footer">
      <p><strong>${header}</strong></p>
      <p>${footer}</p>
      <p style="margin-top: 20px; font-size: 12px; color: #999;">
        هذه فاتورة إلكترونية تم إنشاؤها بواسطة Cashier Pro
      </p>
    </div>
  </div>
</body>
</html>
`.trim();
  }

  return content;
}

// Helper functions for thermal receipt
function centerText(text: string, width: number): string {
  const padding = Math.max(0, Math.floor((width - text.length) / 2));
  return ' '.repeat(padding) + text;
}

function padRight(text: string, width: number): string {
  return text.padEnd(width, ' ').substring(0, width);
}

function padLeft(text: string, width: number): string {
  return text.padStart(width, ' ').substring(0, width);
}

function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? text.substring(0, maxLength - 2) + '..' : text;
}

function formatDate(date: Date | string | number, full = false): string {
  const d = new Date(date);
  if (full) {
    return d.toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getPaymentMethodLabel(method: string): string {
  const labels: Record<string, string> = {
    cash: 'نقدي',
    card: 'بطاقة',
    credit: 'آجل',
  };
  return labels[method] || method;
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    Paid: 'مدفوع',
    Hold: 'محفوظ',
    Void: 'ملغي',
    Refunded: 'مسترجع',
  };
  return labels[status] || status;
}

