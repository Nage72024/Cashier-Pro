import { useState } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, Wallet, Pause, Percent, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useCartStore, type CartLine } from '@/store/cartStore';

interface CartPanelProps {
  cart: CartLine[];
  total: number;
  onCheckout: () => void;
  onHold: () => void;
  isLoading: boolean;
}

export const CartPanel = ({ cart, total, onCheckout, onHold, isLoading }: CartPanelProps) => {
  const { updateQuantity, removeItem, updateItemDiscount, updateItemNote, generalDiscount, setGeneralDiscount, getSubtotal, getTotalDiscount } = useCartStore();
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [discountItemId, setDiscountItemId] = useState<string | null>(null);
  const [discountValue, setDiscountValue] = useState('');
  const [showGeneralDiscountModal, setShowGeneralDiscountModal] = useState(false);
  const [generalDiscountValue, setGeneralDiscountValue] = useState(generalDiscount.toString());
  const [editingQuantityId, setEditingQuantityId] = useState<string | null>(null);
  const [quantityInput, setQuantityInput] = useState('');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteItemId, setNoteItemId] = useState<string | null>(null);
  const [noteValue, setNoteValue] = useState('');

  const handleItemDiscount = (lineId: string) => {
    const item = cart.find((i) => i.lineId === lineId);
    setDiscountValue(item?.discount?.toString() ?? '0');
    setDiscountItemId(lineId);
    setShowDiscountModal(true);
  };

  const handleApplyItemDiscount = () => {
    if (discountItemId) {
      const discount = parseFloat(discountValue) || 0;
      updateItemDiscount(discountItemId, discount);
      setShowDiscountModal(false);
      setDiscountItemId(null);
      setDiscountValue('0');
    }
  };

  const handleApplyGeneralDiscount = () => {
    const discount = parseFloat(generalDiscountValue) || 0;
    setGeneralDiscount(discount);
    setShowGeneralDiscountModal(false);
  };

  const subtotal = getSubtotal();
  const totalDiscount = getTotalDiscount();

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          سلة المبيعات
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto space-y-2 mb-4">
          {cart.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">السلة فارغة</p>
          ) : (
            cart.map((item) => {
              const itemTotal = item.price * item.quantity;
              const itemDiscount = item.discount ?? 0;
              const itemFinalTotal = itemTotal - itemDiscount;
              const isEditingQuantity = editingQuantityId === item.lineId;
              
              return (
                <div key={item.lineId} className="border rounded-lg p-3">
                  <div className="flex items-start gap-2 mb-2">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.name}</p>
                      {item.note && (
                        <p className="text-xs text-muted-foreground italic mt-1">{item.note}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {Number(item.price).toFixed(2)} EGP × {item.quantity}
                        {itemDiscount > 0 && (
                          <span className="text-destructive mr-2">
                            {' '}
                            - خصم: {itemDiscount.toFixed(2)} EGP
                          </span>
                        )}
                      </p>
                      <p className="text-xs font-semibold mt-1">
                        الإجمالي: {itemFinalTotal.toFixed(2)} EGP
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => removeItem(item.lineId)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        const newQty = Math.max(0, item.quantity - 1);
                        if (newQty === 0) {
                          removeItem(item.lineId);
                        } else {
                          updateQuantity(item.lineId, newQty);
                        }
                      }}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    {isEditingQuantity ? (
                      <Input
                        type="number"
                        min="1"
                        value={quantityInput}
                        onChange={(e) => setQuantityInput(e.target.value)}
                        onBlur={() => {
                          const qty = parseInt(quantityInput) || 1;
                          if (qty === 0) {
                            removeItem(item.lineId);
                          } else {
                            updateQuantity(item.lineId, qty);
                          }
                          setEditingQuantityId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const qty = parseInt(quantityInput) || 1;
                            if (qty === 0) {
                              removeItem(item.lineId);
                            } else {
                              updateQuantity(item.lineId, qty);
                            }
                            setEditingQuantityId(null);
                          } else if (e.key === 'Escape') {
                            setEditingQuantityId(null);
                          }
                        }}
                        className="flex-1 text-center"
                        autoFocus
                      />
                    ) : (
                      <span
                        className="flex-1 text-center font-medium cursor-pointer hover:bg-accent py-1 rounded"
                        onClick={() => {
                          setQuantityInput(item.quantity.toString());
                          setEditingQuantityId(item.lineId);
                        }}
                      >
                        {item.quantity}
                      </span>
                    )}
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleItemDiscount(item.lineId)}
                      title="خصم على المنتج"
                    >
                      <Percent className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        setNoteItemId(item.lineId);
                        setNoteValue(item.note || '');
                        setShowNoteModal(true);
                      }}
                      title="ملاحظات"
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t pt-4 space-y-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span>المجموع الفرعي</span>
              <span>{subtotal.toFixed(2)} EGP</span>
            </div>
            {totalDiscount > 0 && (
              <div className="flex items-center justify-between text-sm text-destructive">
                <span>إجمالي الخصومات</span>
                <span>-{totalDiscount.toFixed(2)} EGP</span>
              </div>
            )}
            <div className="flex items-center justify-between text-lg font-bold pt-2 border-t">
              <span>الإجمالي</span>
              <span>{total.toFixed(2)} EGP</span>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setGeneralDiscountValue(generalDiscount.toString());
              setShowGeneralDiscountModal(true);
            }}
            disabled={cart.length === 0}
          >
            <Percent className="h-4 w-4 mr-2" />
            خصم عام
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={onHold}
            disabled={cart.length === 0 || isLoading}
          >
            <Pause className="h-4 w-4 mr-2" />
            حفظ الطلب
          </Button>
          <Button
            className="w-full"
            onClick={onCheckout}
            disabled={cart.length === 0 || isLoading}
          >
            <Wallet className="h-4 w-4 mr-2" />
            {isLoading ? 'جاري المعالجة...' : 'دفع'}
          </Button>
        </div>

        {/* Modal لخصم المنتج */}
        <Dialog open={showDiscountModal} onOpenChange={setShowDiscountModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>خصم على المنتج</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">مبلغ الخصم (EGP)</label>
                <Input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  min={0}
                  step="0.01"
                  placeholder="0.00"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDiscountModal(false)}>
                إلغاء
              </Button>
              <Button onClick={handleApplyItemDiscount}>تطبيق</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal للملاحظات */}
        <Dialog open={showNoteModal} onOpenChange={setShowNoteModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>ملاحظات على المنتج</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">الملاحظة</label>
                <Textarea
                  value={noteValue}
                  onChange={(e) => setNoteValue(e.target.value)}
                  placeholder="أدخل ملاحظة على المنتج..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNoteModal(false)}>
                إلغاء
              </Button>
              <Button
                onClick={() => {
                  if (noteItemId) {
                    updateItemNote(noteItemId, noteValue);
                    setShowNoteModal(false);
                    setNoteItemId(null);
                    setNoteValue('');
                  }
                }}
              >
                حفظ
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal للخصم العام */}
        <Dialog open={showGeneralDiscountModal} onOpenChange={setShowGeneralDiscountModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>خصم عام على الفاتورة</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">مبلغ الخصم (EGP)</label>
                <Input
                  type="number"
                  value={generalDiscountValue}
                  onChange={(e) => setGeneralDiscountValue(e.target.value)}
                  min={0}
                  step="0.01"
                  placeholder="0.00"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setGeneralDiscount(0);
                  setShowGeneralDiscountModal(false);
                }}
              >
                إلغاء الخصم
              </Button>
              <Button variant="outline" onClick={() => setShowGeneralDiscountModal(false)}>
                إلغاء
              </Button>
              <Button onClick={handleApplyGeneralDiscount}>تطبيق</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};
