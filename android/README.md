# Meyyurai Native Android App (`com.meyyurai.app`)

A standalone **Kotlin + Jetpack Compose** Android mobile application in `android/`.

- **Desktop / Web App Preserved**: `frontend/` and `backend/` remain completely intact.
- **Zero Capacitor**: Pure native Android (Kotlin, Jetpack Compose Material 3, Android WebView, Native Dialer/GPS/SMS/CustomTabs bridge).
- **Direct USB Installation (No Manual APK File Transfer)**: Connects directly to your PC over a USB cable via `adb` (`installDebug` / `android run` / Android Studio **Run ▶**), tunneling `localhost:8081` & `localhost:5000` over USB (`adb reverse`).

## Requirements

1. **Android Studio** (or Google **Android CLI** + Android SDK Platform-Tools & API 35 platform) installed on Windows.
2. **Android Phone (Android 8.0+ / API 26+)** with **Developer Options -> USB Debugging** turned ON.
3. **USB Data Cable** connecting the phone to this PC.

## How to Transfer & Run Over USB Cable

### Option A: Using Android Studio (Recommended)
1. Start the Meyyurai desktop/web servers on your PC (`http://localhost:8081`).
2. Connect your Android phone via USB and accept **"Allow USB debugging"**.
3. Run port forwarding over USB:
   ```powershell
   cd c:\Users\sharlie\Documents\meyyurai\android
   .\usb-run.ps1 -ForwardOnly
   ```
4. Open `c:\Users\sharlie\Documents\meyyurai\android` in **Android Studio**, select your USB phone in the device dropdown, and click **Run (▶)**. Android Studio installs and launches the app directly over USB.

### Option B: Using Command Line (`usb-run.bat` / `usb-run.ps1`)
1. Install Google `android` CLI & SDK (one-time if not installed yet):
   ```powershell
   curl -fsSL https://dl.google.com/android/cli/latest/windows_x86_64/install.cmd -o "%TEMP%\i.cmd" && "%TEMP%\i.cmd"
   android sdk install platform-tools "platforms;android-35" "build-tools;35.0.0"
   ```
2. Connect phone over USB and run:
   ```powershell
   cd c:\Users\sharlie\Documents\meyyurai\android
   .\usb-run.ps1
   ```
   This forwards ports `8081` & `5000` over the USB cable and directly installs & opens **Meyyurai** on your phone.

## Native Mobile Capabilities Included
- **Offline Emergency SOS Sheet (`SOS 112` top action)**: One-tap native Android dialer for `112`, `108`, `181`, `1098`, `1930`, `1962`, native Android GPS reader, and SMS/share live location (`maps.google.com/?q=lat,lon`) even if disconnected from the PC server.
- **Native Location, File Upload & Portals**: Grants runtime Android GPS for Emergency Help, opens Android's native file picker for Evidence Vault uploads, routes `tel:`/`sms:` links to phone apps, and opens external Google OAuth / Gazette portals in Chrome Custom Tabs (`meyyurai://auth/callback` deep-link registered).

*(Optional: For hosted production deployment without USB tethering, set `MEYYURAI_WEB_URL=https://your-domain` in `android/gradle.properties`.)*
