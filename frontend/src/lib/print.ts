import { Order, Payment } from '@/types';
import { formatPrice, formatDate, formatTime } from './utils';

export function printInvoice(order: Order, payment: Payment) {
  const itemsHtml = order.items
    .map((item) => {
      const extrasTotal = (item.extrasJson || []).reduce(
        (sum, e) => sum + Number(e.extraPrice) * item.quantity,
        0,
      );
      const itemTotal = (Number(item.unitPrice) + (item.extrasJson || []).reduce((s, e) => s + Number(e.extraPrice), 0)) * item.quantity;
      return `
        <tr>
          <td style="padding:4px 8px;border-bottom:1px solid #eee;">${item.productName}</td>
          <td style="padding:4px 8px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
          <td style="padding:4px 8px;border-bottom:1px solid #eee;text-align:left;">${formatPrice(item.unitPrice)}</td>
          <td style="padding:4px 8px;border-bottom:1px solid #eee;text-align:left;">${formatPrice(itemTotal)}</td>
        </tr>
        ${(item.extrasJson || []).map(e => `<tr style="color:#666;font-size:12px;"><td colspan="4" style="padding:2px 16px;">+ ${e.extraNameAr} (${formatPrice(e.extraPrice)})</td></tr>`).join('')}
      `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8" />
      <title>فاتورة رقم ${payment.invoiceNumber}</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: 'Cairo', Arial, sans-serif; max-width: 400px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 16px; margin-bottom: 16px; }
        .header h1 { font-size: 24px; margin: 0 0 8px; }
        .info { margin-bottom: 16px; }
        .info-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #f5f5f5; padding: 8px; text-align: right; }
        .total-row { font-weight: bold; font-size: 16px; }
        .footer { text-align: center; margin-top: 24px; border-top: 1px dashed #999; padding-top: 12px; }
        @media print { button { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>مطعم درايف إن</h1>
        <p style="margin:0;color:#666;">Drive-In Restaurant</p>
        <p style="margin:4px 0 0;font-size:13px;">${formatDate(payment.paidAt)} — ${formatTime(payment.paidAt)}</p>
      </div>

      <div class="info">
        <div class="info-row"><span>رقم الفاتورة:</span><strong>${payment.invoiceNumber}</strong></div>
        <div class="info-row"><span>رقم الطلب:</span><strong>#${order.orderNumber}</strong></div>
        <div class="info-row"><span>رقم السيارة:</span><strong>${order.carNumber}</strong></div>
        ${order.customerName ? `<div class="info-row"><span>اسم العميل:</span><strong>${order.customerName}</strong></div>` : ''}
      </div>

      <table>
        <thead>
          <tr>
            <th>الصنف</th>
            <th>الكمية</th>
            <th>السعر</th>
            <th>الإجمالي</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="3" style="padding:8px;text-align:right;">المجموع الكلي:</td>
            <td style="padding:8px;">${formatPrice(order.totalAmount)}</td>
          </tr>
          <tr>
            <td colspan="3" style="padding:4px 8px;text-align:right;">طريقة الدفع:</td>
            <td style="padding:4px 8px;">${payment.paymentMethod === 'cash' ? 'نقداً' : payment.paymentMethod === 'card' ? 'بطاقة' : payment.paymentMethod}</td>
          </tr>
          <tr>
            <td colspan="3" style="padding:4px 8px;text-align:right;">المبلغ المدفوع:</td>
            <td style="padding:4px 8px;">${formatPrice(payment.amountPaid)}</td>
          </tr>
          ${Number(payment.changeAmount) > 0 ? `
          <tr>
            <td colspan="3" style="padding:4px 8px;text-align:right;">الباقي:</td>
            <td style="padding:4px 8px;">${formatPrice(payment.changeAmount)}</td>
          </tr>` : ''}
        </tfoot>
      </table>

      <div class="footer">
        <p>شكراً لزيارتكم! 🙏</p>
      </div>
      <script>window.onload = function() { window.print(); setTimeout(() => window.close(), 500); }</script>
    </body>
    </html>
  `;

  const win = window.open('', '_blank', 'width=500,height=600');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}
