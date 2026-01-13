import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import type { Product } from '@/lib/ipcApi/catalog';

interface ProductVariantModalProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onAdd: (item: {
    productId: string;
    variantId: string | null;
    name: string;
    price: number;
    quantity: number;
    modifiers?: Array<{ id: string; name: string; additionalPrice: number }>;
  }) => void;
}

export const ProductVariantModal = ({ open, product, onClose, onAdd }: ProductVariantModalProps) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<Array<{ id: string; name: string; additionalPrice: number }>>([]);
  const [quantity, setQuantity] = useState(1);
  const [customPrice, setCustomPrice] = useState<number | null>(null);

  if (!product) return null;

  const selectedVariant = product.variants?.find((v: any) => v.id === selectedVariantId);
  const basePrice = customPrice ?? Number(selectedVariant ? (selectedVariant as any).price || product.price : product.price);
  const modifiersTotal = selectedModifiers.reduce((sum, m) => sum + m.additionalPrice, 0);
  const finalPrice = basePrice + modifiersTotal;

  const handleAdd = () => {
    const productName = selectedVariant
      ? `${product.name} - ${(selectedVariant as any).size || (selectedVariant as any).color || ''}`
      : product.name;

    onAdd({
      productId: product.id,
      variantId: selectedVariantId,
      name: productName,
      price: finalPrice,
      quantity,
      modifiers: selectedModifiers.length > 0 ? selectedModifiers : undefined,
    });
    handleClose();
  };

  const handleClose = () => {
    setSelectedVariantId(null);
    setSelectedModifiers([]);
    setQuantity(1);
    setCustomPrice(null);
    onClose();
  };

  const toggleModifier = (modifier: any) => {
    setSelectedModifiers((prev) => {
      const exists = prev.find((m) => m.id === modifier.id);
      if (exists) {
        return prev.filter((m) => m.id !== modifier.id);
      }
      return [...prev, { id: modifier.id, name: modifier.name, additionalPrice: modifier.additional_price || 0 }];
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-2">
              <Label>اختر المقاس/اللون</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={selectedVariantId === null ? 'default' : 'outline'}
                  onClick={() => setSelectedVariantId(null)}
                >
                  بدون
                </Button>
                {product.variants.map((variant: any) => (
                  <Button
                    key={variant.id}
                    variant={selectedVariantId === variant.id ? 'default' : 'outline'}
                    onClick={() => setSelectedVariantId(variant.id)}
                  >
                    {variant.size || variant.color || variant.id.slice(0, 8)}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {product.modifiers && product.modifiers.length > 0 && (
            <div className="space-y-2">
              <Label>الإضافات</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {product.modifiers.map((modifier: any) => {
                  const isSelected = selectedModifiers.some((m) => m.id === modifier.id);
                  return (
                    <label
                      key={modifier.id}
                      className="flex items-center justify-between p-2 border rounded-lg cursor-pointer hover:bg-accent"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleModifier(modifier)}
                          className="h-4 w-4"
                        />
                        <span>{modifier.name}</span>
                      </div>
                      <span className="text-sm font-medium">+{(modifier.additional_price || 0).toFixed(2)} EGP</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="quantity">الكمية</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="customPrice">تعديل السعر (اختياري)</Label>
            <Input
              id="customPrice"
              type="number"
              min="0"
              step="0.01"
              value={customPrice ?? ''}
              onChange={(e) => setCustomPrice(e.target.value ? parseFloat(e.target.value) : null)}
              placeholder="اتركه فارغاً لاستخدام السعر الافتراضي"
            />
          </div>

          <div className="border-t pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>السعر الأساسي</span>
              <span>{basePrice.toFixed(2)} EGP</span>
            </div>
            {modifiersTotal > 0 && (
              <div className="flex justify-between text-sm">
                <span>الإضافات</span>
                <span>+{modifiersTotal.toFixed(2)} EGP</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>الإجمالي</span>
              <span>{(finalPrice * quantity).toFixed(2)} EGP</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            إلغاء
          </Button>
          <Button onClick={handleAdd}>إضافة للسلة</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
