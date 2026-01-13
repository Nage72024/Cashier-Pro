# حل مشاكل البناء - Cashier Pro

## المشاكل والحلول

### 1. مشكلة "Access is denied" عند البناء

**الخطأ:**
```
⨯ remove F:\Cashier-Pro\backend\release\win-unpacked\Cashier Pro.exe: Access is denied.
```

**السبب:** البرنامج `Cashier Pro.exe` مفتوح أو ملفات قيد الاستخدام.

**الحل:**
```powershell
cd backend
npm run clean:release
npm run dist:win
```

السكريبت `clean-release.ps1` يقوم تلقائياً بـ:
- ✅ إيقاف أي نسخة مفتوحة من البرنامج
- ✅ حذف مجلد `win-unpacked`
- ✅ تنظيف cache الخاص بـ electron-builder

---

### 2. مشكلة Symbolic Links في winCodeSign

**الخطأ:**
```
ERROR: Cannot create symbolic link : A required privilege is not held by the client.
```

**السبب:** electron-builder يحاول تحميل winCodeSign الذي يحتوي على ملفات macOS مع symbolic links، لكن المستخدم لا يملك الصلاحيات المطلوبة.

**الحلول:**

#### الحل 1: استخدام السكريبت المحدث (موصى به)

السكريبت `clean-release.ps1` الآن يقوم بتنظيف cache تلقائياً:

```powershell
cd backend
npm run clean:release
npm run dist:win
```

#### الحل 2: حذف Cache يدوياً

```powershell
# حذف cache الخاص بـ electron-builder
Remove-Item -Path "$env:LOCALAPPDATA\electron-builder\Cache\winCodeSign" -Recurse -Force -ErrorAction SilentlyContinue
```

#### الحل 3: تشغيل PowerShell كمسؤول

1. افتح PowerShell كمسؤول (Run as Administrator)
2. ثم قم بالبناء:
   ```powershell
   cd F:\Cashier-Pro\backend
   npm run dist:win
   ```

#### الحل 4: تعطيل Code Signing تماماً

تم تحديث `package.json` لتعطيل code signing:
- `sign: false`
- `CSC_LINK=false` في environment variables
- تنظيف cache تلقائياً

---

## الاستخدام

### الطريقة الموصى بها:

```powershell
# من المجلد الرئيسي
npm run dist:win
```

أو:

```powershell
cd backend
npm run clean:release
npm run dist:win
```

### إذا استمرت المشكلة:

1. **أغلق جميع نوافذ PowerShell/CMD**
2. **افتح PowerShell كمسؤول**
3. **انتقل للمجلد:**
   ```powershell
   cd F:\Cashier-Pro\backend
   ```
4. **نظف cache يدوياً:**
   ```powershell
   Remove-Item -Path "$env:LOCALAPPDATA\electron-builder\Cache" -Recurse -Force
   ```
5. **قم بالبناء:**
   ```powershell
   npm run dist:win
   ```

---

## ملاحظات إضافية

### تحذير Bundle Size

```
(!) Some chunks are larger than 500 kB after minification.
```

هذا تحذير وليس خطأ. يمكن تحسينه لاحقاً باستخدام:
- Code splitting
- Dynamic imports
- Manual chunks configuration

### تحذير Dynamic Import

```
(!) F:/Cashier-Pro/frontend/src/lib/ipcApi/sales.ts is dynamically imported...
```

هذا أيضاً تحذير وليس خطأ. يمكن تحسينه لاحقاً.

### تحذير Author Missing

```
• author is missed in the package.json
```

يمكن إضافة author في `backend/package.json`:
```json
{
  "author": "Your Name <your.email@example.com>"
}
```

---

## الملفات المحدثة

- ✅ `backend/clean-release.ps1` - سكريبت التنظيف المحدث
- ✅ `backend/package.json` - إضافة `CSC_LINK=false` وتعطيل code signing
- ✅ `BUILD_FIX.md` - هذا الدليل

---

**آخر تحديث:** 2025-12-03
