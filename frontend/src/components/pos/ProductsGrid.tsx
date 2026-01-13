import { useMemo } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useCartStore } from '@/store/cartStore';
import type { Product } from '@/lib/ipcApi/catalog';
import { getImageSrc } from '@/utils/imageUtils';

interface ProductsGridProps {
  searchTerm: string;
  products: Product[];
  onProductSelect?: (product: Product) => void;
  isLoading?: boolean;
}

export const ProductsGrid = ({ searchTerm, products, onProductSelect, isLoading }: ProductsGridProps) => {
  const addItem = useCartStore((state) => state.addItem);

  const filteredProducts = useMemo(() => {
    if (!searchTerm) return products;
    const term = searchTerm.toLowerCase();
    return products.filter((p) => 
      p.name.toLowerCase().includes(term) ||
      p.barcode?.toLowerCase().includes(term) ||
      p.sku?.toLowerCase().includes(term)
    );
  }, [products, searchTerm]);

  const handleAddToCart = (product: Product) => {
    const hasVariants = product.variants && product.variants.length > 0;
    const hasModifiers = product.modifiers && product.modifiers.length > 0;

    if (hasVariants || hasModifiers) {
      onProductSelect?.(product);
    } else {
      addItem({
        productId: product.id,
        name: product.name,
        price: Number(product.price),
        quantity: 1,
        variantId: null,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-12 w-12 text-muted-foreground mb-4 animate-spin" />
        <p className="text-muted-foreground">جاري تحميل المنتجات...</p>
      </div>
    );
  }

  if (filteredProducts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Search className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">
          {searchTerm ? 'لا توجد منتجات مطابقة' : 'لا توجد منتجات'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {filteredProducts.map((product) => {
        const hasVariants = product.variants && product.variants.length > 0;
        const hasModifiers = product.modifiers && product.modifiers.length > 0;
        const stockQuantity = product.stockQuantity ?? 0;
        const isOutOfStock = stockQuantity <= 0;

        return (
          <Card
            key={product.id}
            className={`cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105 ${
              isOutOfStock ? 'opacity-50' : ''
            }`}
          >
            <CardContent className="p-4">
              {product.images && product.images.length > 0 && (
                <div className="mb-2 h-24 bg-muted rounded flex items-center justify-center overflow-hidden">
                  <img
                    src={getImageSrc(product.images[0].url) || undefined}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="mb-2">
                <h3 className="font-semibold text-sm line-clamp-2">{product.name}</h3>
                <p className="text-xs text-muted-foreground">{product.category || product.categoryDetails?.name}</p>
                {isOutOfStock && (
                  <p className="text-xs text-destructive mt-1">غير متوفر</p>
                )}
                {stockQuantity > 0 && stockQuantity < 10 && (
                  <p className="text-xs text-amber-600 mt-1">المخزون: {stockQuantity}</p>
                )}
              </div>
              <div className="flex items-center justify-between mt-3">
                <span className="text-lg font-bold">{Number(product.price).toFixed(2)} EGP</span>
                <Button
                  size="sm"
                  onClick={() => handleAddToCart(product)}
                  disabled={isOutOfStock}
                  title={hasVariants || hasModifiers ? 'اختر الخيارات' : undefined}
                >
                  {hasVariants || hasModifiers ? 'اختر' : 'إضافة'}
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
