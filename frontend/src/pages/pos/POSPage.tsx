import { useMemo, useState, useEffect, useRef } from 'react';
import { Power, User, Pause, LayoutDashboard, Scan, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { useCreateInvoice, useHoldOrder } from '@/hooks/queries/useSales';
import { useCatalogCategories } from '@/hooks/queries/useCatalog';
import { ProductsGrid } from '@/components/pos/ProductsGrid';
import { CartPanel } from '@/components/pos/CartPanel';
import { PaymentModal, type PaymentLine } from '@/components/pos/PaymentModal';
import { CustomerSelectionModal } from '@/components/pos/CustomerSelectionModal';
import { HeldOrdersModal } from '@/components/pos/HeldOrdersModal';
import { OffersDrawer } from '@/components/pos/OffersDrawer';
import { ProductVariantModal } from '@/components/pos/ProductVariantModal';
import { hardwareApi, cashApi, catalogApi, settingsApi, shiftsApi } from '@/lib/ipcApi';
import { generateReceiptContent } from '@/utils/receiptTemplate';
import type { Product } from '@/lib/ipcApi/catalog';

export const POSPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { items: cart, getTotal, clearCart, generalDiscount } = useCartStore();
  
  const { data: shiftStatus } = useQuery({
    queryKey: ['shifts', 'status'],
    queryFn: () => shiftsApi.getStatus(),
    refetchInterval: 30000,
  });

  const createInvoiceMutation = useCreateInvoice();
  const holdOrderMutation = useHoldOrder();

  const [searchTerm, setSearchTerm] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showHeldOrdersModal, setShowHeldOrdersModal] = useState(false);
  const [showOffersDrawer, setShowOffersDrawer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showVariantModal, setShowVariantModal] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F2: Customer selection
      if (e.key === 'F2') {
        e.preventDefault();
        setShowCustomerModal(true);
      }
      // F3: Hold order
      else if (e.key === 'F3') {
        e.preventDefault();
        if (cart.length > 0) {
          handleHoldOrder();
        }
      }
      // F4: Payment
      else if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0) {
          handleCheckout();
        }
      }
      // F5: Held orders
      else if (e.key === 'F5') {
        e.preventDefault();
        setShowHeldOrdersModal(true);
      }
      // F6: Focus search
      else if (e.key === 'F6') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      // F7: Focus barcode
      else if (e.key === 'F7') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      }
      // ESC: Clear search
      else if (e.key === 'Escape') {
        if (searchTerm) {
          setSearchTerm('');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, searchTerm]); // Removed handleHoldOrder and handleCheckout from dependencies

  const { data: categories } = useCatalogCategories(
    user ? { actorId: user.id } : undefined
  );

  const { data: products } = useQuery({
    queryKey: ['catalog', 'products', selectedCategoryId],
    queryFn: () => catalogApi.list({
      actorId: user!.id,
      categoryId: selectedCategoryId,
      limit: 100,
      page: 1,
    }),
    enabled: !!user,
  });

  const total = useMemo(() => getTotal(), [cart, getTotal]);

  const addItem = useCartStore((state) => state.addItem);

  // معالجة الباركود
  useEffect(() => {
    const handleBarcodeScan = async () => {
      if (barcodeInput.length >= 3) {
        try {
          const results = await catalogApi.search(barcodeInput);
          if (results && results.length > 0) {
            const product = results[0];
            const hasVariants = product.variants && product.variants.length > 0;
            const hasModifiers = product.modifiers && product.modifiers.length > 0;
            
            if (!hasVariants && !hasModifiers) {
              addItem({
                productId: product.id,
                name: product.name,
                price: Number(product.price),
                quantity: 1,
                variantId: null,
              });
              setBarcodeInput('');
            } else {
              setSelectedProduct(product);
              setShowVariantModal(true);
              setBarcodeInput('');
            }
          }
        } catch (error) {
          console.error('Barcode search error:', error);
        }
      }
    };

    const timer = setTimeout(handleBarcodeScan, 500);
    return () => clearTimeout(timer);
  }, [barcodeInput, addItem]);

  const filteredProducts = useMemo(() => {
    if (!products?.items) return [];
    return products.items;
  }, [products]);

  const handleCheckout = () => {
    if (!cart.length) return;
    if (!shiftStatus || (shiftStatus as any).status !== 'OPEN') {
      alert('يجب فتح وردية قبل إتمام البيع. يرجى فتح وردية جديدة من صفحة الورديات.');
      navigate('/shifts');
      return;
    }
    setShowPaymentModal(true);
  };

  const handlePayment = async (payments: PaymentLine[], print: boolean = true) => {
    if (!user) {
      alert('يجب تسجيل الدخول أولاً');
      return;
    }
    if (!shiftStatus || (shiftStatus as any).status !== 'OPEN') {
      alert('يجب فتح وردية قبل إتمام البيع.');
      navigate('/shifts');
      return;
    }

    try {
      const payload = {
        storeMode: 'Retail' as const,
        type: 'TakeAway' as const,
        customerId: selectedCustomer ? String(selectedCustomer) : null,
        items: cart.map((item) => ({
          productId: String(item.productId),
          variantId: item.variantId ? String(item.variantId) : null,
          name: String(item.name),
          price: Number(item.price),
          quantity: Number(item.quantity),
          discount: Number(item.discount ?? 0),
          modifiers: item.modifiers ? item.modifiers.map((m) => ({
            id: String(m.id),
            name: String(m.name),
            additionalPrice: Number(m.additionalPrice),
          })) : undefined,
        })),
        payments: payments.map((p) => ({
          method: String(p.method),
          amount: Number(p.amount),
          reference: p.reference ? String(p.reference) : undefined,
        })),
        shiftId: (shiftStatus as any)?.id ? String((shiftStatus as any).id) : null,
        actorId: String(user.id),
        generalDiscount: Number(generalDiscount ?? 0),
      };

      const result = await createInvoiceMutation.mutateAsync(payload);
      setShowPaymentModal(false);
      
      const hasCashPayment = payments.some((p) => p.method.toLowerCase() === 'cash');
      if (hasCashPayment && user) {
        try {
          await cashApi.openDrawer(user.id);
        } catch (error) {
          console.error('Failed to open cash drawer:', error);
        }
      }

      if (result.invoiceId && print) {
        try {
          const { salesApi } = await import('@/lib/ipcApi/sales');
          const [invoice, printSettings] = await Promise.all([
            salesApi.get(result.invoiceId),
            settingsApi.printGet().catch(() => null),
          ]);
          
          const receiptContent = generateReceiptContent(invoice, {
            headerMessage: printSettings?.headerMessage || undefined,
            footerMessage: printSettings?.footerMessage || undefined,
            paperSize: (printSettings?.paperSize as 'thermal' | 'a4') || 'thermal',
          });
          
          await hardwareApi.print({ content: receiptContent });
        } catch (error) {
          console.error('Failed to print receipt:', error);
        }
      }
      
      clearCart();
      setSelectedCustomer(null);
      
      // Show success message
      alert(`تم إنشاء الفاتورة بنجاح!\nرقم الفاتورة: ${result.invoiceNumber}`);
    } catch (error) {
      console.error('Checkout error:', error);
      alert('حدث خطأ أثناء إنشاء الفاتورة');
    }
  };

  const handleHoldOrder = async () => {
    if (!user || !cart.length) return;

    try {
      const payload = {
        items: cart.map((item) => ({
          productId: String(item.productId),
          variantId: item.variantId ? String(item.variantId) : null,
          name: String(item.name),
          price: Number(item.price),
          quantity: Number(item.quantity),
          discount: Number(item.discount ?? 0),
          modifiers: item.modifiers ? item.modifiers.map((m) => ({
            id: String(m.id),
            name: String(m.name),
            additionalPrice: Number(m.additionalPrice),
          })) : undefined,
        })),
        payments: [{ 
          method: 'Cash', 
          amount: Number(total) 
        }],
        customerId: selectedCustomer ? String(selectedCustomer) : null,
        shiftId: (shiftStatus as any)?.id ? String((shiftStatus as any).id) : null,
        actorId: String(user.id),
        generalDiscount: Number(generalDiscount ?? 0),
      };

      await holdOrderMutation.mutateAsync(payload);
      clearCart();
      setSelectedCustomer(null);
      alert('تم حفظ الطلب بنجاح!');
    } catch (error) {
      console.error('Hold order error:', error);
      alert('حدث خطأ أثناء حفظ الطلب');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setShowVariantModal(true);
  };

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="border-b bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">نقطة البيع</h1>
            <p className="text-sm text-muted-foreground">
              {user?.username} - {shiftStatus && 'shiftNumber' in (shiftStatus as any) ? `الوردية #${(shiftStatus as any).shiftNumber}` : 'لا توجد وردية'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate('/dashboard')}>
              <LayoutDashboard className="h-4 w-4 mr-2" />
              لوحة التحكم
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowHeldOrdersModal(true)} title="F5">
              <Pause className="h-4 w-4 mr-2" />
              الطلبات المحفوظة
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowCustomerModal(true)} title="F2">
              <User className="h-4 w-4 mr-2" />
              {selectedCustomer ? 'تغيير العميل' : 'العميل'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <Power className="h-4 w-4 mr-2" />
              خروج
            </Button>
          </div>
        </div>
      </header>

      {(!shiftStatus || (shiftStatus as any).status !== 'OPEN') && (
        <div className="bg-destructive/10 border border-destructive text-destructive m-4 p-4 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <div>
              <p className="font-semibold">لا توجد وردية مفتوحة</p>
              <p className="text-sm">يجب فتح وردية قبل إتمام أي عملية بيع</p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => navigate('/shifts')}
          >
            فتح وردية جديدة
          </Button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-4 border-b space-y-2">
            <div className="flex gap-2">
              <Input
                ref={searchInputRef}
                placeholder="ابحث بالاسم... (F6)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1"
                autoFocus
              />
              <div className="relative">
                <Scan className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={barcodeInputRef}
                  placeholder="مسح الباركود... (F7)"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="w-48 pr-10"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && barcodeInput.length >= 3) {
                      e.preventDefault();
                    }
                  }}
                />
              </div>
            </div>
            
            {categories && categories.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                <Button
                  variant={selectedCategoryId === null ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategoryId(null)}
                >
                  الكل
                </Button>
                {categories.map((category) => (
                  <Button
                    key={category.id}
                    variant={selectedCategoryId === category.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategoryId(category.id)}
                  >
                    {category.name}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <ProductsGrid 
              searchTerm={searchTerm} 
              products={filteredProducts} 
              onProductSelect={handleProductSelect}
              isLoading={false}
            />
          </div>
        </div>

        <aside className="w-96 border-l bg-card p-4">
          <CartPanel
            cart={cart}
            total={total}
            onCheckout={handleCheckout}
            onHold={handleHoldOrder}
            isLoading={createInvoiceMutation.isPending || holdOrderMutation.isPending}
          />
        </aside>
      </div>

      <PaymentModal
        open={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        total={total}
        onConfirm={handlePayment}
      />

      <CustomerSelectionModal
        open={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        onSelect={(customerId) => {
          setSelectedCustomer(customerId);
          setShowCustomerModal(false);
        }}
        selectedCustomer={selectedCustomer}
      />

      <HeldOrdersModal
        open={showHeldOrdersModal}
        onClose={() => setShowHeldOrdersModal(false)}
      />

      <ProductVariantModal
        open={showVariantModal}
        product={selectedProduct}
        onClose={() => {
          setShowVariantModal(false);
          setSelectedProduct(null);
        }}
        onAdd={(item) => {
          addItem(item);
        }}
      />

      <OffersDrawer
        open={showOffersDrawer}
        onClose={() => setShowOffersDrawer(false)}
      />
    </div>
  );
};
