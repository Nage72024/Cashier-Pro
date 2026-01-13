# إعداد Git ورفع المشروع على GitHub

## الخطوة 1: تثبيت Git

إذا لم يكن Git مثبتاً على جهازك، قم بتنزيله من:
https://git-scm.com/download/win

أو استخدم winget:
```powershell
winget install --id Git.Git -e --source winget
```

## الخطوة 2: إعداد Git (إذا كان أول استخدام)

```powershell
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## الخطوة 3: رفع المشروع على GitHub

بعد تثبيت Git، قم بتنفيذ الأوامر التالية:

```powershell
# الانتقال إلى مجلد المشروع
cd F:\Cashier-Pro

# تهيئة مستودع Git (إذا لم يكن موجوداً)
git init

# إضافة الريبو البعيد
git remote add origin https://github.com/Nage72024/Cashier-Pro.git

# إضافة جميع الملفات
git add .

# عمل commit
git commit -m "Initial commit: Cashier Pro project"

# رفع المشروع على GitHub
git branch -M main
git push -u origin main
```

## ملاحظات مهمة:

1. تأكد من أن الريبو على GitHub فارغ أو أنك تريد استبدال محتواه
2. إذا كان الريبو يحتوي على ملفات (مثل README)، استخدم:
   ```powershell
   git pull origin main --allow-unrelated-histories
   ```
   قبل الـ push

3. قد يُطلب منك إدخال اسم المستخدم وكلمة المرور لـ GitHub

