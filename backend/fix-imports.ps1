$files = Get-ChildItem -Path "F:\Cashier-Pro\backend\src" -Recurse -Filter "*.ts"

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    
    # Replace relative imports
    $content = $content -replace "from '\.\.\/core\/", "from '@/core/"
    $content = $content -replace "from '\.\.\/infrastructure\/", "from '@/infrastructure/"  
    $content = $content -replace "from '\.\.\/application\/", "from '@/application/"
    $content = $content -replace "from '\.\.\/config\/", "from '@/config/"
    $content = $content -replace "from '\.\.\/utils\/", "from '@/utils/"
    
    Set-Content -Path $file.FullName -Value $content -NoNewline
}

Write-Host "Fixed $($files.Count) files!"
