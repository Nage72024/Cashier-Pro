import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useHeldOrders, useResumeHeldOrder, useDeleteHeldOrder } from '@/hooks/queries/useSales';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';

interface HeldOrdersModalProps {
  open: boolean;
  onClose: () => void;
}

export const HeldOrdersModal = ({ open, onClose }: HeldOrdersModalProps) => {
  const { data: heldOrders } = useHeldOrders();
  const resumeMutation = useResumeHeldOrder();
  const deleteMutation = useDeleteHeldOrder();
  const loadCart = useCartStore((state) => state.loadCart);
  const { user } = useAuthStore();

  const handleResume = async (reference: string) => {
    try {
      const payload = await resumeMutation.mutateAsync(reference);
      if (payload.items) {
        loadCart(
          payload.items.map((item: any) => ({
            productId: item.productId,
            variantId: item.variantId || null,
            name: item.name || '',
            price: item.price || 0,
            quantity: item.quantity || 1,
            discount: item.discount || 0,
            modifiers: item.modifiers,
          })),
          payload.generalDiscount || 0,
        );
      }
      onClose();
    } catch (error) {
      console.error('Resume order error:', error);
    }
  };

  const handleDelete = async (reference: string) => {
    if (!user || !confirm('هل أنت متأكد من حذف هذا الطلب؟')) return;
    try {
      await deleteMutation.mutateAsync({ reference, actorId: user.id });
    } catch (error) {
      console.error('Delete order error:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>الطلبات المحفوظة</DialogTitle>
        </DialogHeader>
        <div className="max-h-96 overflow-y-auto space-y-2">
          {heldOrders && heldOrders.length > 0 ? (
            heldOrders.map((order: any) => (
              <div key={order.id} className="border rounded-lg p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">الطلب #{order.reference}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString('ar-EG')} - {order.total.toFixed(2)} EGP
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleResume(order.reference)}
                    disabled={resumeMutation.isPending}
                  >
                    استئناف
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(order.reference)}
                    disabled={deleteMutation.isPending}
                  >
                    حذف
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8">لا توجد طلبات محفوظة</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
