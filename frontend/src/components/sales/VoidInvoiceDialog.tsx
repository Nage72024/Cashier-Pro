import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface VoidInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
  invoiceNumber: string;
  isLoading?: boolean;
}

export const VoidInvoiceDialog = ({
  open,
  onOpenChange,
  onConfirm,
  invoiceNumber,
  isLoading,
}: VoidInvoiceDialogProps) => {
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    onConfirm(reason);
    setReason('');
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>إلغاء الفاتورة</AlertDialogTitle>
          <AlertDialogDescription>
            هل أنت متأكد من إلغاء الفاتورة رقم <strong>{invoiceNumber}</strong>؟ 
            هذا الإجراء لا يمكن التراجع عنه وسيتم إرجاع المخزون.
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="space-y-2">
          <Label htmlFor="reason">سبب الإلغاء (اختياري)</Label>
          <Textarea
            id="reason"
            placeholder="أدخل سبب إلغاء الفاتورة..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>إلغاء</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-red-600 hover:bg-red-700"
          >
            {isLoading ? 'جاري الإلغاء...' : 'تأكيد الإلغاء'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

