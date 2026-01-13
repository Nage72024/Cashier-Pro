# 🛒 نظام نقطة البيع (POS)

## 📝 الوصف

نظام نقطة بيع متكامل يدعم جميع الميزات اللازمة لإدارة المبيعات في الوقت الفعلي.

## 🎯 الميزات الرئيسية

### 1️⃣ إدارة المنتجات
- ✅ عرض المنتجات في شبكة منظمة
- ✅ صور المنتجات مع دعم app:// protocol
- ✅ حالة المخزون (متوفر/نفد/قليل)
- ✅ البحث بالاسم
- ✅ مسح الباركود التلقائي
- ✅ فلترة حسب الفئات

### 2️⃣ إدارة السلة
- ✅ إضافة منتجات للسلة
- ✅ تعديل الكمية (زيادة/نقص/تعديل مباشر)
- ✅ حذف منتجات من السلة
- ✅ خصم على المنتج الواحد
- ✅ خصم عام على الفاتورة
- ✅ ملاحظات على المنتج
- ✅ عرض الإجماليات الفورية

### 3️⃣ Product Variants
- ✅ اختيار المقاس/اللون قبل الإضافة
- ✅ أسعار مختلفة للـ variants
- ✅ عرض واضح في modal منفصل

### 4️⃣ Product Modifiers
- ✅ اختيار إضافات متعددة
- ✅ سعر إضافي لكل modifier
- ✅ عرض في السلة والفاتورة

### 5️⃣ Held Orders (الطلبات المحفوظة)
- ✅ حفظ الطلب الحالي
- ✅ استعراض جميع الطلبات المحفوظة
- ✅ استئناف طلب محفوظ
- ✅ حذف طلب محفوظ

### 6️⃣ الدفع
- ✅ طرق دفع متعددة (نقدي، فيزا، آجل)
- ✅ دفع جزئي (Split Payment)
- ✅ حساب المتبقي تلقائياً
- ✅ مرجع للدفع غير النقدي
- ✅ فتح درج الكاش للدفع النقدي

### 7️⃣ الطباعة
- ✅ طباعة الفاتورة (Thermal/A4)
- ✅ خيار الطباعة التلقائية
- ✅ رسائل الرأس/التذييل
- ✅ فتح درج الكاش من الطابعة

### 8️⃣ إدارة العملاء
- ✅ اختيار عميل للفاتورة
- ✅ بحث عن العملاء
- ✅ بدون عميل (Walk-in)

### 9️⃣ الورديات
- ✅ التحقق من الوردية المفتوحة
- ✅ ربط الفواتير بالوردية
- ✅ تحذير إذا لم تكن هناك وردية مفتوحة

### 🔟 Keyboard Shortcuts
- `F2` - اختيار العميل
- `F3` - حفظ الطلب
- `F4` - الدفع
- `F5` - الطلبات المحفوظة
- `F6` - التركيز على البحث
- `F7` - التركيز على الباركود
- `ESC` - مسح البحث

## 🏗️ البنية

```
pages/pos/
├── POSPage.tsx          # الصفحة الرئيسية
└── README.md            # هذا الملف

components/pos/
├── ProductsGrid.tsx              # عرض المنتجات
├── CartPanel.tsx                 # لوحة السلة
├── PaymentModal.tsx              # modal الدفع
├── CustomerSelectionModal.tsx   # modal اختيار العميل
├── HeldOrdersModal.tsx          # modal الطلبات المحفوظة
├── ProductVariantModal.tsx      # modal اختيار variants/modifiers
└── OffersDrawer.tsx             # drawer العروض
```

## 🔌 APIs المستخدمة

### Sales API
```typescript
salesApi.createInvoice()    // إنشاء فاتورة جديدة
salesApi.hold()             // حفظ طلب
salesApi.heldList()         // استعراض الطلبات المحفوظة
salesApi.heldResume()       // استئناف طلب
salesApi.heldDelete()       // حذف طلب
salesApi.list()             // قائمة الفواتير
salesApi.get()              // الحصول على فاتورة
```

### Catalog API
```typescript
catalogApi.search()         // البحث عن منتجات
catalogApi.categories()     // الحصول على الفئات
catalogApi.list()           // قائمة المنتجات
```

### Cash API
```typescript
cashApi.openDrawer()        // فتح درج الكاش
```

### Hardware API
```typescript
hardwareApi.print()         // طباعة
```

### Settings API
```typescript
settingsApi.printGet()      // إعدادات الطباعة
```

### Shifts API
```typescript
shiftsApi.getStatus()       // حالة الوردية الحالية
```

## 📊 State Management

### Cart Store (Zustand)
```typescript
// الإجراءات
addItem()              // إضافة منتج
updateQuantity()       // تحديث الكمية
removeItem()          // حذف منتج
updateItemDiscount()  // تحديث خصم المنتج
updateItemNote()      // تحديث ملاحظة المنتج
setGeneralDiscount()  // تعيين خصم عام
clearCart()           // مسح السلة
loadCart()            // تحميل سلة محفوظة

// الحسابات
getSubtotal()         // المجموع الفرعي
getTotalDiscount()    // إجمالي الخصومات
getTotal()            // الإجمالي النهائي
```

### Auth Store (Zustand)
```typescript
user                  // المستخدم الحالي
login()               // تسجيل الدخول
logout()              // تسجيل الخروج
```

## 🎨 UI/UX

### تحسينات التصميم
- ✨ Animations على المنتجات (hover, scale)
- ✨ Loading states
- ✨ Toast notifications
- ✨ Auto-focus على البحث
- ✨ Click to edit للكمية
- ✨ تحذيرات واضحة

### الألوان والأيقونات
- 🛒 ShoppingCart - سلة المبيعات
- 🔍 Search - البحث
- 📷 Scan - الباركود
- 👤 User - العميل
- ⏸️ Pause - حفظ الطلب
- 💳 Wallet - الدفع
- 🖨️ Printer - الطباعة
- ➕ Plus - إضافة
- ➖ Minus - نقص
- 🗑️ Trash - حذف
- 💰 Percent - خصم
- 📝 FileText - ملاحظات

## 🔒 الصلاحيات

يتطلب النظام:
- تسجيل دخول صحيح
- وردية مفتوحة
- صلاحيات البيع (من permission system)

## 🚀 الاستخدام

### تشغيل المشروع
```bash
# Frontend
cd frontend
npm install
npm run dev

# Backend
cd backend
npm install
npm run dev
```

### فتح نقطة البيع
1. سجل الدخول
2. افتح وردية من `/shifts`
3. انتقل إلى `/pos`
4. ابدأ البيع! 🎉

## 🧪 الاختبار

### سيناريوهات الاختبار
1. **فاتورة بسيطة**: منتج واحد + دفع نقدي
2. **مع variants**: اختر مقاس/لون
3. **مع modifiers**: اختر إضافات
4. **مع خصومات**: خصم منتج + خصم عام
5. **طلب محفوظ**: احفظ واستأنف
6. **دفع متعدد**: نقدي + فيزا
7. **باركود**: امسح منتج
8. **بحث**: ابحث بالاسم
9. **طباعة**: اطبع فاتورة
10. **درج الكاش**: افتح الدرج

## 📈 الأداء

- ⚡ React Query للـ caching
- ⚡ Zustand للـ state management
- ⚡ Debounced search (300ms)
- ⚡ Optimistic updates
- ⚡ Lazy loading للصور

## 🐛 التصحيح

### مشاكل شائعة

**مشكلة**: لا تظهر المنتجات
- **الحل**: تأكد من وجود منتجات في قاعدة البيانات

**مشكلة**: لا يمكن إتمام البيع
- **الحل**: تأكد من فتح وردية

**مشكلة**: الباركود لا يعمل
- **الحل**: ركز على حقل الباركود (F7)

**مشكلة**: الطباعة لا تعمل
- **الحل**: تأكد من إعدادات الطابعة في `/settings`

## 📚 المراجع

- [shadcn/ui](https://ui.shadcn.com/) - مكتبة المكونات
- [React Query](https://tanstack.com/query/latest) - إدارة البيانات
- [Zustand](https://zustand-demo.pmnd.rs/) - إدارة الحالة
- [Tailwind CSS](https://tailwindcss.com/) - التنسيقات

## ✨ الخلاصة

نظام POS متكامل وجاهز للاستخدام في بيئة إنتاجية! 🚀

