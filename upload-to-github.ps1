# سكريبت لرفع المشروع على GitHub
# Cashier-Pro Project Upload Script

Write-Host "=== رفع المشروع على GitHub ===" -ForegroundColor Cyan
Write-Host ""

# البحث عن Git
$gitPath = $null
$possiblePaths = @(
    "C:\Program Files\Git\bin\git.exe",
    "C:\Program Files (x86)\Git\bin\git.exe",
    "$env:LOCALAPPDATA\Programs\Git\bin\git.exe"
)

foreach ($path in $possiblePaths) {
    if (Test-Path $path) {
        $gitPath = $path
        Write-Host "تم العثور على Git في: $path" -ForegroundColor Green
        break
    }
}

if (-not $gitPath) {
    Write-Host "لم يتم العثور على Git. يرجى تثبيت Git أولاً:" -ForegroundColor Red
    Write-Host "1. قم بتحميل Git من: https://git-scm.com/download/win" -ForegroundColor Yellow
    Write-Host "2. أو استخدم: winget install --id Git.Git -e --source winget" -ForegroundColor Yellow
    Write-Host "3. بعد التثبيت، أعد تشغيل PowerShell ثم شغّل هذا السكريبت مرة أخرى" -ForegroundColor Yellow
    exit 1
}

# استخدام Git
function Invoke-Git {
    param([string[]]$Arguments)
    & $gitPath $Arguments
}

# التحقق من وجود مجلد .git
if (-not (Test-Path .git)) {
    Write-Host "تهيئة مستودع Git..." -ForegroundColor Yellow
    Invoke-Git @("init")
    if ($LASTEXITCODE -ne 0) {
        Write-Host "فشل في تهيئة مستودع Git" -ForegroundColor Red
        exit 1
    }
}

# التحقق من وجود remote
$remoteExists = Invoke-Git @("remote", "get-url", "origin") 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "إضافة الريبو البعيد..." -ForegroundColor Yellow
    Invoke-Git @("remote", "add", "origin", "https://github.com/Nage72024/Cashier-Pro.git")
    if ($LASTEXITCODE -ne 0) {
        Write-Host "فشل في إضافة الريبو البعيد" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "الريبو البعيد موجود بالفعل: $remoteExists" -ForegroundColor Green
    # تحديث الريبو البعيد إذا كان مختلفاً
    Invoke-Git @("remote", "set-url", "origin", "https://github.com/Nage72024/Cashier-Pro.git")
}

# إضافة الملفات
Write-Host "إضافة الملفات..." -ForegroundColor Yellow
Invoke-Git @("add", ".")
if ($LASTEXITCODE -ne 0) {
    Write-Host "فشل في إضافة الملفات" -ForegroundColor Red
    exit 1
}

# التحقق من وجود تغييرات
$status = Invoke-Git @("status", "--porcelain")
if ([string]::IsNullOrWhiteSpace($status)) {
    Write-Host "لا توجد تغييرات للرفع" -ForegroundColor Yellow
} else {
    # عمل commit
    Write-Host "إنشاء commit..." -ForegroundColor Yellow
    Invoke-Git @("commit", "-m", "Initial commit: Cashier Pro project")
    if ($LASTEXITCODE -ne 0) {
        Write-Host "فشل في إنشاء commit" -ForegroundColor Red
        exit 1
    }
}

# تعيين الفرع الرئيسي
Write-Host "تعيين الفرع الرئيسي..." -ForegroundColor Yellow
Invoke-Git @("branch", "-M", "main")

# رفع المشروع
Write-Host "رفع المشروع على GitHub..." -ForegroundColor Yellow
Write-Host "ملاحظة: قد يُطلب منك إدخال اسم المستخدم وكلمة المرور لـ GitHub" -ForegroundColor Cyan
Invoke-Git @("push", "-u", "origin", "main")

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "تم رفع المشروع بنجاح على GitHub!" -ForegroundColor Green
    Write-Host "الرابط: https://github.com/Nage72024/Cashier-Pro" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "فشل في رفع المشروع. تحقق من:" -ForegroundColor Red
    Write-Host "1. أن الريبو على GitHub موجود ويمكنك الوصول إليه" -ForegroundColor Yellow
    Write-Host "2. أن لديك صلاحيات الكتابة على الريبو" -ForegroundColor Yellow
    Write-Host "3. أن اسم المستخدم وكلمة المرور صحيحة" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "إذا كان الريبو يحتوي على ملفات، جرب:" -ForegroundColor Yellow
    Write-Host "  git pull origin main --allow-unrelated-histories" -ForegroundColor Cyan
    Write-Host "  git push -u origin main" -ForegroundColor Cyan
}

