param(
    [switch]$ForwardOnly,
    [switch]$CheckOnly
)

$ErrorActionPreference = "Stop"

Write-Host "=== Meyyurai Native Android USB Deploy ===" -ForegroundColor Cyan

# 1. Locate adb executable
$adbCmd = Get-Command adb -ErrorAction SilentlyContinue
$adbPath = if ($adbCmd) { $adbCmd.Source } else { "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" }

if (-not (Test-Path $adbPath)) {
    Write-Host "ERROR: 'adb' (Android SDK Platform-Tools) was not found." -ForegroundColor Red
    Write-Host "Install Google Android CLI or Android Studio first:" -ForegroundColor Yellow
    Write-Host '  curl -fsSL https://dl.google.com/android/cli/latest/windows_x86_64/install.cmd -o "%TEMP%\i.cmd" && "%TEMP%\i.cmd"'
    Write-Host "  android sdk install platform-tools"
    exit 1
}

# 2. Detect USB-connected Android device
$deviceLines = & $adbPath devices | Where-Object { $_ -match "\t(device|unauthorized|offline)$" }
if (-not $deviceLines) {
    Write-Host "No Android phone detected over USB." -ForegroundColor Red
    Write-Host "1. Connect your Android phone using a USB data cable."
    Write-Host "2. On your phone: Settings -> Developer Options -> Enable USB Debugging."
    Write-Host "3. Re-run this script."
    exit 1
}

$unauthorized = $deviceLines | Where-Object { $_ -match "\tunauthorized$" }
if ($unauthorized) {
    Write-Host "Device found over USB, but authorization is pending." -ForegroundColor Yellow
    Write-Host "Unlock your Android phone screen and tap 'Allow USB debugging'."
    exit 1
}

$onlineLine = ($deviceLines | Where-Object { $_ -match "\tdevice$" } | Select-Object -First 1)
if (-not $onlineLine) {
    Write-Host "Connected USB device is not online yet. Please reconnect the USB cable." -ForegroundColor Red
    exit 1
}

$serial = ($onlineLine -split "\s+")[0].Trim()
Write-Host "Connected USB device: $serial" -ForegroundColor Green

# 3. Forward local Meyyurai desktop servers to the phone over USB (no Wi-Fi/IP changes needed)
Write-Host "Forwarding Meyyurai ports over USB cable (8081 & 5000)..."
& $adbPath -s $serial reverse tcp:8081 tcp:8081
& $adbPath -s $serial reverse tcp:5000 tcp:5000

if ($CheckOnly -or $ForwardOnly) {
    Write-Host "USB port forwarding active. localhost:8081 and localhost:5000 are live on your phone." -ForegroundColor Green
    exit 0
}

# 4. Build and stream-install directly onto the USB device (no manual APK transfer, no Capacitor)
$androidCli = Get-Command android -ErrorAction SilentlyContinue
if ($androidCli) {
    Write-Host "Deploying directly to USB phone using 'android run'..." -ForegroundColor Cyan
    & $androidCli.Source run --device $serial
    exit $LASTEXITCODE
}

$gradlew = Join-Path $PSScriptRoot "gradlew.bat"
if (Test-Path $gradlew) {
    Write-Host "Installing directly via Gradle USB installDebug..." -ForegroundColor Cyan
    Push-Location $PSScriptRoot
    & $gradlew installDebug
    $exitCode = $LASTEXITCODE
    Pop-Location
    if ($exitCode -ne 0) { exit $exitCode }

    Write-Host "Launching Meyyurai on your phone..." -ForegroundColor Green
    & $adbPath -s $serial shell am start -n "com.meyyurai.app/.MainActivity"
    exit $LASTEXITCODE
}

Write-Host "USB forwarding (8081 & 5000) is active!" -ForegroundColor Green
Write-Host "Open 'c:\Users\sharlie\Documents\meyyurai\android' in Android Studio and click Run (Shift+F10) to push the app straight to your phone over USB." -ForegroundColor Yellow
