# Cashier Pro - البناء للإنتاج

## المتطلبات

قبل البناء، تأكد من:
- ✅ Node.js >= 18
- ✅ npm >= 9
- ✅ جميع التبعيات مثبتة
- ✅ قاعدة البيانات معدة
- ✅ ملف `.env.production` جاهز

## خطوات البناء

### 1. تجهيز البيئة

```bash
# من المجلد الرئيسي
cd F:\Cashier-Pro
npm run install:all
```

### 2. إعداد ملف الإنتاج

```bash
cd backend
copy .env.example .env.production
```

ثم عدّل `.env.production`:
```env
NODE_ENV=production
DATABASE_URL="file:./cashier-pro.db"
ENCRYPTION_KEY="your-32-byte-hex-key-here"
JWT_SECRET="your-jwt-secret-here"
LICENSE_API_URL="https://your-api.com/api/v1/activate"
LICENSE_API_TIMEOUT=10000
LICENSE_GRACE_PERIOD_DAYS=7
LOG_LEVEL=info
ENABLE_DEBUG=false
```

### 3. البناء للنظام المطلوب

#### Windows:
```bash
cd F:\Cashier-Pro
npm run build
npm run dist:win
```

#### macOS:
```bash
npm run dist:mac
```

#### Linux:
```bash
npm run dist:linux
```

### 4. الملفات الناتجة

ستجد الملفات في: `F:\Cashier-Pro\backend\release\`

**Windows:**
- `Cashier-Pro-Setup-1.0.0.exe` (NSIS Installer)

**macOS:**
- `Cashier-Pro-1.0.0-arm64.dmg`
- `Cashier-Pro-1.0.0-x64.dmg`

**Linux:**
- `Cashier-Pro-1.0.0-x86_64.AppImage`
- `cashier-pro_1.0.0_amd64.deb`

## الأيقونات

يجب إضافة الأيقونات في `backend/build/`:

```
backend/build/
  ├── icon.ico       (Windows - 256x256)
  ├── icon.icns      (macOS)
  └── icon.png       (Linux - 512x512)
```

### إنشاء الأيقونات:

1. احصل على شعار بحجم 1024x1024 PNG
2. استخدم أدوات مثل:
   - **Windows (.ico):** `electron-icon-maker` أو Photoshop
   - **macOS (.icns):** `electron-icon-maker` أو `iconutil`
   - **Linux (.png):** مباشرة من الصورة الأصلية

```bash
npm install -g electron-icon-maker
electron-icon-maker --input=logo.png --output=backend/build/
```

## التوقيع الرقمي (اختياري)

### Windows Code Signing:

```json
"win": {
  "certificateFile": "path/to/certificate.pfx",
  "certificatePassword": "your-password",
  "signingHashAlgorithms": ["sha256"],
  "signDlls": true
}
```

### macOS Code Signing:

```json
"mac": {
  "identity": "Developer ID Application: Your Name (TEAM_ID)",
  "hardenedRuntime": true,
  "gatekeeperAssess": false,
  "entitlements": "build/entitlements.mac.plist",
  "entitlementsInherit": "build/entitlements.mac.plist"
}
```

## Auto Update (متقدم)

لتفعيل التحديث التلقائي:

1. رفع الملفات على server
2. إضافة `publish` في `electron-builder`:

```json
"publish": {
  "provider": "generic",
  "url": "https://your-server.com/updates/"
}
```

3. إضافة كود التحديث في `main/index.ts`:

```typescript
import { autoUpdater } from 'electron-updater';

autoUpdater.checkForUpdatesAndNotify();
```

## اختبار البناء

بعد البناء:

1. ✅ تثبيت البرنامج
2. ✅ اختبار التفعيل
3. ✅ اختبار جميع الميزات
4. ✅ التأكد من عمل قاعدة البيانات
5. ✅ التأكد من Logs
6. ✅ اختبار إلغاء التثبيت

## Troubleshooting

### خطأ: "Cannot find module @prisma/client"

```bash
cd backend
npx prisma generate
npm run build
```

### خطأ: "Application does not have code signature"

- قم بالتوقيع الرقمي للتطبيق
- أو عطّل Gatekeeper مؤقتاً على macOS

### خطأ: "ASAR integrity check failed"

```json
"asar": false
```

مؤقتاً لتعطيل ASAR.

## Checklist النهائي

قبل التوزيع:

- [ ] تغيير جميع المفاتيح في `.env.production`
- [ ] إضافة الأيقونات
- [ ] اختبار التثبيت على جهاز نظيف
- [ ] اختبار التفعيل
- [ ] اختبار جميع الميزات
- [ ] التأكد من عدم وجود console.log في الكود
- [ ] توثيق رقم الإصدار
- [ ] إنشاء Release Notes

## مثال على الأوامر الكاملة

```bash
# 1. Install
cd F:\Cashier-Pro
npm run install:all

# 2. Setup DB
cd backend
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed

# 3. Build Frontend
cd ../frontend
npm run build

# 4. Build Backend & Package
cd ../backend
npm run build

# 5. Create Installer (Windows)
npm run dist:win

# Done! Check backend/release/
```

---

**النتيجة:** ملف تثبيت جاهز للتوزيع! 🎉

