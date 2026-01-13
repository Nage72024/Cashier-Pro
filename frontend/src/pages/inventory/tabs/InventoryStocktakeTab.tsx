import { useState, useMemo } from 'react';
import { Lock, Unlock, Play, CheckCircle, Save, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  useStockCountSessions,
  useStartStockCount,
  useCompleteStockCount,
  useLockStocktake,
  useUnlockStocktake,
  useRecordStockCount,
} from '@/hooks/queries/useStock';
import { useStockList } from '@/hooks/queries/useInventory';
import { useCatalogSearch } from '@/hooks/queries/useCatalog';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

type StocktakeItem = {
  productId: string;
  productName: string;
  variantId?: string | null;
  variantInfo?: string | null;
  expectedQty: number;
  countedQty: number;
  difference: number;
};

export const InventoryStocktakeTab = () => {
  const { user } = useAuthStore();
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [stocktakeItems, setStocktakeItems] = useState<Map<string, StocktakeItem>>(new Map());

  const { data: sessions = [], isLoading } = useStockCountSessions();
  const { data: stockData } = useStockList({ limit: 1000 });
  const { data: searchResults = [] } = useCatalogSearch(searchTerm);
  const startStockCount = useStartStockCount();
  const completeStockCount = useCompleteStockCount();
  const lockStocktake = useLockStocktake();
  const unlockStocktake = useUnlockStocktake();
  const recordStockCount = useRecordStockCount();

  const activeSession = sessions.find((s) => s.status === 'IN_PROGRESS' || s.status === 'LOCKED');

  // Initialize stocktake items from stock data
  useMemo(() => {
    if (stockData?.items && activeSession) {
      const itemsMap = new Map<string, StocktakeItem>();
      stockData.items.forEach((item) => {
        const key = `${item.id}-${null}`;
        itemsMap.set(key, {
          productId: item.id,
          productName: item.name,
          variantId: null,
          variantInfo: null,
          expectedQty: item.quantity,
          countedQty: item.quantity,
          difference: 0,
        });
      });
      setStocktakeItems(itemsMap);
    }
  }, [stockData, activeSession]);

  const handleStartSession = async () => {
    if (!user) return;
    try {
      const session = await startStockCount.mutateAsync({
        countedBy: user.id,
        locationId: null,
        notes: null,
      });
      setSelectedSessionId(session.id);
      window.alert('تم بدء جلسة الجرد بنجاح');
    } catch (error: any) {
      window.alert(error?.message || 'فشل بدء جلسة الجرد');
    }
  };

  const handleLockSession = async (sessionId: string) => {
    if (!user) return;
    try {
      await lockStocktake.mutateAsync({ sessionId, actorId: user.id });
      window.alert('تم قفل جلسة الجرد بنجاح');
    } catch (error: any) {
      window.alert(error?.message || 'فشل قفل جلسة الجرد');
    }
  };

  const handleUnlockSession = async (sessionId: string) => {
    if (!user) return;
    try {
      await unlockStocktake.mutateAsync({ sessionId, actorId: user.id });
      window.alert('تم فتح قفل جلسة الجرد بنجاح');
    } catch (error: any) {
      window.alert(error?.message || 'فشل فتح قفل جلسة الجرد');
    }
  };

  const handleCountedQtyChange = (key: string, value: number) => {
    const item = stocktakeItems.get(key);
    if (item) {
      const newItem = {
        ...item,
        countedQty: value,
        difference: value - item.expectedQty,
      };
      setStocktakeItems(new Map(stocktakeItems.set(key, newItem)));
    }
  };

  const handleRecordItem = async (item: StocktakeItem) => {
    if (!activeSession) return;
    try {
      await recordStockCount.mutateAsync({
        sessionId: activeSession.id,
        productId: item.productId,
        variantId: item.variantId || null,
        expectedQty: item.expectedQty,
        countedQty: item.countedQty,
      });
    } catch (error: any) {
      window.alert(error?.message || 'فشل تسجيل العنصر');
    }
  };

  const handleUpdateAll = async () => {
    if (!activeSession) return;
    if (!window.confirm('هل أنت متأكد من تطبيق جميع التعديلات؟')) {
      return;
    }

    try {
      const promises = Array.from(stocktakeItems.values()).map((item) =>
        recordStockCount.mutateAsync({
          sessionId: activeSession.id,
          productId: item.productId,
          variantId: item.variantId || null,
          expectedQty: item.expectedQty,
          countedQty: item.countedQty,
        }),
      );
      await Promise.all(promises);
      window.alert('تم تطبيق جميع التعديلات بنجاح');
    } catch (error: any) {
      window.alert(error?.message || 'فشل تطبيق التعديلات');
    }
  };

  const handleCompleteSession = async (sessionId: string) => {
    if (!user) return;
    if (!window.confirm('هل أنت متأكد من إنهاء جلسة الجرد؟ سيتم تطبيق جميع التعديلات.')) {
      return;
    }
    try {
      await completeStockCount.mutateAsync({ sessionId, actorId: user.id });
      setStocktakeItems(new Map());
      setSelectedSessionId(null);
      window.alert('تم إنهاء جلسة الجرد بنجاح');
    } catch (error: any) {
      window.alert(error?.message || 'فشل إنهاء جلسة الجرد');
    }
  };

  const filteredItems = useMemo(() => {
    if (!searchTerm) return Array.from(stocktakeItems.values());
    const term = searchTerm.toLowerCase();
    return Array.from(stocktakeItems.values()).filter(
      (item) => item.productName.toLowerCase().includes(term),
    );
  }, [stocktakeItems, searchTerm]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>الجرد</CardTitle>
            <Button
              onClick={handleStartSession}
              disabled={startStockCount.isPending || !!activeSession}
            >
              <Play className="h-4 w-4 mr-2" />
              {activeSession ? 'جلسة نشطة' : 'بدء الجرد'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {activeSession && (
            <div className="mb-4 p-4 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">جلسة نشطة: {activeSession.reference}</div>
                  <div className="text-sm text-muted-foreground">
                    الحالة: {activeSession.status === 'LOCKED' ? 'مقفلة' : 'قيد التنفيذ'}
                  </div>
                </div>
                <div className="flex gap-2">
                  {activeSession.status === 'IN_PROGRESS' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleLockSession(activeSession.id)}
                      disabled={lockStocktake.isPending}
                    >
                      <Lock className="h-4 w-4 mr-2" />
                      قفل الجلسة
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUnlockSession(activeSession.id)}
                      disabled={unlockStocktake.isPending}
                    >
                      <Unlock className="h-4 w-4 mr-2" />
                      فتح القفل
                    </Button>
                  )}
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleCompleteSession(activeSession.id)}
                    disabled={completeStockCount.isPending}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    إنهاء الجلسة
                  </Button>
                </div>
              </div>
            </div>
          )}

          {activeSession && activeSession.status !== 'LOCKED' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث عن منتج..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-9"
                  />
                </div>
                <Button onClick={handleUpdateAll} disabled={recordStockCount.isPending}>
                  <Save className="h-4 w-4 mr-2" />
                  تنفيذ الجرد (تحديث الكل)
                </Button>
              </div>

              {filteredItems.length > 0 ? (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>اسم المنتج</TableHead>
                        <TableHead>الكمية بالنظام</TableHead>
                        <TableHead>الكمية الفعلية</TableHead>
                        <TableHead>الفرق</TableHead>
                        <TableHead>الإجراء</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredItems.map((item) => {
                        const key = `${item.productId}-${item.variantId || null}`;
                        return (
                          <TableRow key={key}>
                            <TableCell className="font-medium">{item.productName}</TableCell>
                            <TableCell>{item.expectedQty}</TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                value={item.countedQty}
                                onChange={(e) =>
                                  handleCountedQtyChange(key, Number(e.target.value) || 0)
                                }
                                className="w-24"
                                min="0"
                              />
                            </TableCell>
                            <TableCell
                              className={cn(
                                'font-medium',
                                item.difference > 0
                                  ? 'text-green-600'
                                  : item.difference < 0
                                    ? 'text-red-600'
                                    : '',
                              )}
                            >
                              {item.difference > 0 ? '+' : ''}
                              {item.difference}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRecordItem(item)}
                                disabled={recordStockCount.isPending}
                              >
                                <Save className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  {searchTerm ? 'لا توجد نتائج للبحث' : 'لا توجد منتجات في المخزون'}
                </div>
              )}
            </div>
          )}

          {!activeSession && (
            <>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">جاري التحميل...</div>
              ) : sessions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">لا توجد جلسات جرد</div>
              ) : (
                <div className="space-y-2">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className={cn(
                        'p-4 border rounded-lg',
                        session.status === 'IN_PROGRESS' || session.status === 'LOCKED'
                          ? 'bg-muted'
                          : '',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{session.reference}</div>
                          <div className="text-sm text-muted-foreground">
                            الحالة: {session.status === 'IN_PROGRESS' ? 'قيد التنفيذ' : session.status === 'LOCKED' ? 'مقفلة' : 'مكتملة'}
                            {session.startedAt && ` | بدأت: ${new Date(session.startedAt).toLocaleDateString('ar-EG')}`}
                            {session.completedAt && ` | اكتملت: ${new Date(session.completedAt).toLocaleDateString('ar-EG')}`}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {session.status === 'IN_PROGRESS' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedSessionId(session.id);
                                  handleLockSession(session.id);
                                }}
                                disabled={lockStocktake.isPending}
                              >
                                <Lock className="h-4 w-4 mr-2" />
                                قفل
                              </Button>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleCompleteSession(session.id)}
                                disabled={completeStockCount.isPending}
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                إنهاء
                              </Button>
                            </>
                          )}
                          {session.status === 'LOCKED' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedSessionId(session.id);
                                  handleUnlockSession(session.id);
                                }}
                                disabled={unlockStocktake.isPending}
                              >
                                <Unlock className="h-4 w-4 mr-2" />
                                فتح القفل
                              </Button>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleCompleteSession(session.id)}
                                disabled={completeStockCount.isPending}
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                إنهاء
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
