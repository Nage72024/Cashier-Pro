# Script to clean release directory before building
# This fixes the "Access is denied" error when electron-builder tries to remove files

Write-Host "Cleaning release directory..." -ForegroundColor Yellow

# Kill any running Cashier Pro processes
Write-Host "Checking for running Cashier Pro processes..." -ForegroundColor Cyan
$processes = Get-Process | Where-Object { 
    $_.ProcessName -like "*Cashier*" -or 
    $_.MainWindowTitle -like "*Cashier*" -or
    $_.Path -like "*Cashier Pro*"
}

if ($processes) {
    Write-Host "Found $($processes.Count) running process(es). Stopping..." -ForegroundColor Yellow
    $processes | Stop-Process -Force
    Start-Sleep -Seconds 2
} else {
    Write-Host "No running processes found." -ForegroundColor Green
}

# Remove win-unpacked directory
$unpackedPath = Join-Path $PSScriptRoot "release\win-unpacked"
if (Test-Path $unpackedPath) {
    Write-Host "Removing win-unpacked directory..." -ForegroundColor Cyan
    try {
        Remove-Item -Path $unpackedPath -Recurse -Force -ErrorAction Stop
        Write-Host "Successfully removed win-unpacked directory" -ForegroundColor Green
    } catch {
        Write-Host "Failed to remove directory: $_" -ForegroundColor Red
        Write-Host "Please close any running instances of Cashier Pro and try again." -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "win-unpacked directory does not exist." -ForegroundColor Green
}

# Remove any installer files
$releasePath = Join-Path $PSScriptRoot "release"
if (Test-Path $releasePath) {
    $installerFiles = Get-ChildItem -Path $releasePath -Filter "*.exe" -ErrorAction SilentlyContinue
    if ($installerFiles) {
        Write-Host "Removing old installer files..." -ForegroundColor Cyan
        $installerFiles | Remove-Item -Force -ErrorAction SilentlyContinue
    }
}

# Clean electron-builder cache to fix symbolic link issues
Write-Host "Cleaning electron-builder cache..." -ForegroundColor Cyan
$cachePath = "$env:LOCALAPPDATA\electron-builder\Cache\winCodeSign"
if (Test-Path $cachePath) {
    try {
        Remove-Item -Path $cachePath -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "Cache cleaned successfully" -ForegroundColor Green
    } catch {
        Write-Host "Note: Could not clean cache (this is usually OK)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Cleanup complete! You can now run: npm run dist:win" -ForegroundColor Green
