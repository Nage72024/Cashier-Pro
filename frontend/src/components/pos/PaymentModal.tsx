import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, AlertCircle, Printer } from 'lucide-react';

export type PaymentLine = {
  method: string;
  amount: number;
  reference?: string;
};

type PaymentEntry = {
  id: string;
  method: string;
  amount: string;
  reference: string;
};

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  total: number;
  onConfirm: (payments: PaymentLine[], print: boolean) => void;
}

export const PaymentModal = ({ open, onClose, total, onConfirm }: PaymentModalProps) => {
  const [payments, setPayments] = useState<PaymentEntry[]>([
    { id: '1', method: 'Cash', amount: total.toString(), reference: '' },
  ]);
  const [autoPrint, setAutoPrint] = useState(true);

  useEffect(() => {
    if (open) {
      setPayments([{ id: '1', method: 'Cash', amount: total.toString(), reference: '' }]);
    }
  }, [open, total]);

  const addPayment = () => {
    const remaining = getRemaining();
    setPayments([
      ...payments,
      {
        id: Date.now().toString(),
        method: 'Card',
        amount: remaining > 0 ? remaining.toString() : '0',
        reference: '',
      },
    ]);
  };

  const removePayment = (id: string) => {
    if (payments.length > 1) {
      setPayments(payments.filter((p) => p.id !== id));
    }
  };

  const updatePayment = (id: string, field: keyof PaymentEntry, value: string) => {
    setPayments(
      payments.map((p) =>
        p.id === id
          ? { ...p, [field]: value }
          : p,
      ),
    );
  };

  const getTotalPaid = () => {
    return payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
  };

  const getRemaining = () => {
    return Math.max(0, total - getTotalPaid());
  };

  const handleConfirm = (print: boolean = true) => {
    const totalPaid = getTotalPaid();
    if (totalPaid <= 0) return;

    const paymentLines: PaymentLine[] = payments
      .filter((p) => parseFloat(p.amount) > 0)
      .map((p) => ({
        method: p.method,
        amount: parseFloat(p.amount) || 0,
        reference: p.reference || undefined,
      }));

    onConfirm(paymentLines, print);
  };

  const remaining = getRemaining();
  const totalPaid = getTotalPaid();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>الدفع</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-base">الإجمالي</Label>
              <div className="text-2xl font-bold">{total.toFixed(2)} EGP</div>
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-base">المدفوع</Label>
              <div className="text-xl font-semibold">{totalPaid.toFixed(2)} EGP</div>
            </div>
            <div className="flex items-center justify-between border-t pt-2">
              <Label className="text-base font-semibold">المتبقي</Label>
              <div
                className={`text-xl font-bold ${
                  remaining === 0 ? 'text-green-600' : remaining > 0 ? 'text-primary' : 'text-destructive'
                }`}
              >
                {remaining.toFixed(2)} EGP
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">طرق الدفع</Label>
              {remaining > 0 && (
                <Button variant="outline" size="sm" onClick={addPayment}>
                  <Plus className="h-4 w-4 mr-2" />
                  إضافة طريقة دفع
                </Button>
              )}
            </div>

            {payments.map((payment, index) => (
              <div key={payment.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-medium">طريقة الدفع #{index + 1}</Label>
                  {payments.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => removePayment(payment.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor={`method-${payment.id}`}>طريقة الدفع</Label>
                    <select
                      id={`method-${payment.id}`}
                      value={payment.method}
                      onChange={(e) => updatePayment(payment.id, 'method', e.target.value)}
                      className="flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="Cash">نقدي</option>
                      <option value="Card">فيزا</option>
                      <option value="Credit">آجل</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`amount-${payment.id}`}>المبلغ المدفوع</Label>
                    <Input
                      id={`amount-${payment.id}`}
                      type="number"
                      value={payment.amount}
                      onChange={(e) => updatePayment(payment.id, 'amount', e.target.value)}
                      min={0}
                      step="0.01"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                {payment.method !== 'Cash' && (
                  <div className="space-y-2">
                    <Label htmlFor={`reference-${payment.id}`}>المرجع (اختياري)</Label>
                    <Input
                      id={`reference-${payment.id}`}
                      value={payment.reference}
                      onChange={(e) => updatePayment(payment.id, 'reference', e.target.value)}
                      placeholder="رقم المرجع"
                    />
                  </div>
                )}

                {index === payments.length - 1 && remaining > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => updatePayment(payment.id, 'amount', remaining.toString())}
                  >
                    ملء المتبقي ({remaining.toFixed(2)} EGP)
                  </Button>
                )}
              </div>
            ))}
          </div>

          {remaining < 0 && (
            <div className="bg-destructive/10 border border-destructive text-destructive rounded-lg p-3 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">
                المبلغ المدفوع أكبر من الإجمالي! المتبقي: {remaining.toFixed(2)} EGP
              </span>
            </div>
          )}

          {remaining > 0 && totalPaid > 0 && (
            <div className="bg-primary/10 border border-primary text-primary rounded-lg p-3 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">
                المتبقي: {remaining.toFixed(2)} EGP - يرجى إكمال الدفع
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 p-3 border rounded-lg">
            <input
              type="checkbox"
              id="autoPrint"
              checked={autoPrint}
              onChange={(e) => setAutoPrint(e.target.checked)}
              className="h-4 w-4"
            />
            <Label htmlFor="autoPrint" className="cursor-pointer flex items-center gap-2">
              <Printer className="h-4 w-4" />
              طباعة تلقائية بعد الدفع
            </Label>
          </div>
        </div>
        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button
            variant="outline"
            onClick={() => handleConfirm(false)}
            disabled={totalPaid <= 0 || remaining < 0 || (remaining > 0 && totalPaid < total)}
          >
            حفظ بدون طباعة
          </Button>
          <Button
            onClick={() => handleConfirm(true)}
            disabled={totalPaid <= 0 || remaining < 0 || (remaining > 0 && totalPaid < total)}
          >
            حفظ + طباعة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
