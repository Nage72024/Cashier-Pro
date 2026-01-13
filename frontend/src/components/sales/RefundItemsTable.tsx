import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { InvoiceItem } from '@/lib/ipcApi/sales';

interface RefundItemsTableProps {
  items: InvoiceItem[];
  onItemsChange: (refundItems: Array<{ invoiceItemId: string; quantity: number; amount: number }>) => void;
}

export const RefundItemsTable = ({ items, onItemsChange }: RefundItemsTableProps) => {
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const handleQuantityChange = (itemId: string, newQuantity: number, maxQuantity: number) => {
    const validQuantity = Math.max(0, Math.min(newQuantity, maxQuantity));
    
    const newQuantities = {
      ...quantities,
      [itemId]: validQuantity,
    };
    
    if (validQuantity === 0) {
      delete newQuantities[itemId];
    }
    
    setQuantities(newQuantities);

    // Convert to refund items format
    const refundItems = Object.entries(newQuantities)
      .filter(([_, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = items.find(i => i.id === id);
        return {
          invoiceItemId: id,
          quantity: qty,
          amount: item ? item.price * qty : 0,
        };
      });

    onItemsChange(refundItems);
  };

  const incrementQuantity = (itemId: string, maxQuantity: number) => {
    const current = quantities[itemId] || 0;
    handleQuantityChange(itemId, current + 1, maxQuantity);
  };

  const decrementQuantity = (itemId: string, maxQuantity: number) => {
    const current = quantities[itemId] || 0;
    handleQuantityChange(itemId, current - 1, maxQuantity);
  };

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>المنتج</TableHead>
            <TableHead>السعر</TableHead>
            <TableHead>الكمية الأصلية</TableHead>
            <TableHead>الكمية المسترجعة</TableHead>
            <TableHead>الإجمالي</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const refundQty = quantities[item.id] || 0;
            const refundTotal = refundQty * item.price;

            return (
              <TableRow key={item.id}>
                <TableCell className="font-medium">
                  <div>
                    <div>{item.product.name}</div>
                    {item.product.sku && (
                      <div className="text-xs text-muted-foreground">SKU: {item.product.sku}</div>
                    )}
                  </div>
                </TableCell>
                <TableCell>{item.price.toFixed(2)} EGP</TableCell>
                <TableCell>{item.quantity}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => decrementQuantity(item.id, item.quantity)}
                      disabled={refundQty === 0}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <Input
                      type="number"
                      value={refundQty}
                      onChange={(e) =>
                        handleQuantityChange(item.id, parseInt(e.target.value) || 0, item.quantity)
                      }
                      className="w-16 text-center"
                      min={0}
                      max={item.quantity}
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => incrementQuantity(item.id, item.quantity)}
                      disabled={refundQty >= item.quantity}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
                <TableCell className="font-medium">
                  {refundTotal > 0 ? `${refundTotal.toFixed(2)} EGP` : '-'}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

