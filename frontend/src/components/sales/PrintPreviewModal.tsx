import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import type { Invoice } from '@/lib/ipcApi/sales';
import { generateReceiptContent } from '@/utils/receiptTemplate';

interface PrintPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: Invoice;
  onPrint: (paperSize: 'thermal' | 'a4') => void;
  settings?: {
    headerMessage?: string;
    footerMessage?: string;
  };
}

export const PrintPreviewModal = ({
  open,
  onOpenChange,
  invoice,
  onPrint,
  settings,
}: PrintPreviewModalProps) => {
  const [paperSize, setPaperSize] = useState<'thermal' | 'a4'>('thermal');

  const previewContent = generateReceiptContent(invoice, {
    ...settings,
    paperSize,
  });

  const handlePrint = () => {
    onPrint(paperSize);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>معاينة الطباعة</span>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label>نوع الورق:</Label>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value as 'thermal' | 'a4')}
                className="border rounded px-3 py-1.5 text-sm"
              >
                <option value="thermal">حراري (Thermal)</option>
                <option value="a4">A4</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-auto border rounded-lg bg-white">
            {paperSize === 'thermal' ? (
              <pre className="p-4 text-xs font-mono whitespace-pre-wrap">{previewContent}</pre>
            ) : (
              <iframe
                srcDoc={previewContent}
                className="w-full h-full min-h-[500px]"
                title="Print Preview"
              />
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              طباعة
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

