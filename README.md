# Verdant — Personal Habit Tracker & Botanical Productivity System

Verdant is a warm, nature-inspired personal productivity application combining habit tracking, a 7-day weekly task matrix, long-term goals, a curated resource library, real data analytics, a wall-clock accurate Pomodoro focus timer, a private journal, cross-platform reminders, offline caching, and a non-punitive virtual botanical garden.

Built for **₹0 hosting cost** using React, Vite, TypeScript, Tailwind CSS, Recharts, Firebase Authentication, Cloud Firestore, Firebase Hosting, and Capacitor for Android.

---

## 1. Project Setup (Local Development)

1. Place this project folder anywhere convenient (e.g., `~/Projects/verdant` or `C:\Projects\verdant`) and open it in **VS Code**.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser.
5. Run the unit test suite at any time:
   ```bash
   npx tsx --test src/utils/coreLogic.test.ts
   ```

---

## 2. Firebase Configuration (Same Account on Android & Laptop)

Your Firebase configuration is stored in `firebase-applet-config.json`.
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project (`athletic-citron-vdrm3`).
2. **Enable Email/Password Authentication**:
   - Go to **Build → Authentication → Sign-in method**.
   - Click **Add new provider → Email/Password** and enable it.
   - *(Google Sign-In is already pre-configured and works immediately.)*
3. **Verify Cloud Firestore & Security Rules**:
   - Security rules are defined in `firestore.rules` (enforcing strict UID data isolation under `users/{uid}/...`).
   - Indexes are defined in `firestore.indexes.json`.
   - Deploy rules/indexes manually anytime with `firebase deploy --only firestore`.
4. **Account Verification**:
   - When creating an Email/Password account, click the verification link in your inbox so `email_verified` becomes `true` and cloud sync activates across both laptop and Android phone.

---

## 3. Building the Android Debug APK (Capacitor + Android Studio)

Follow these exact 7 steps to install Verdant on your Android phone without Google Play:

1. **Install dependencies**:
   ```bash
   npm install
   npm install @capacitor/android
   ```
2. **Build the React production bundle**:
   ```bash
   npm run build
   ```
3. **Add the Android platform** (first time only):
   ```bash
   npx cap add android
   ```
4. **Synchronise web assets and native plugins (`LocalNotifications`, `Preferences`)**:
   ```bash
   npx cap sync android
   ```
5. **Open Android Studio**:
   ```bash
   npx cap open android
   ```
   - Add app icons by right-clicking `android/app/src/main/res` → **New → Image Asset** and selecting `public/icons/verdant-icon.svg`.
   - Confirm `POST_NOTIFICATIONS` and `SCHEDULE_EXACT_ALARM` permissions in `android/app/src/main/AndroidManifest.xml` for Android 13+.
6. **Generate a Debug APK**:
   - In Android Studio, click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
   - Locate the generated file at `android/app/build/outputs/apk/debug/app-debug.apk`.
7. **Install the APK on your Android phone**:
   - Transfer `app-debug.apk` to your phone (USB or Google Drive) and tap it to install (allow "Install unknown apps" for your file manager).
   - For reliable background reminders, open **Android Settings → Apps → Verdant → Battery → Unrestricted**.

---

## 4. Free Web Deployment (Firebase Hosting — ₹0 Spark Plan)

1. Install Firebase CLI once:
   ```bash
   npm install -g firebase-tools
   ```
2. Log in and select your project:
   ```bash
   firebase login
   firebase use athletic-citron-vdrm3
   ```
3. Build and deploy:
   ```bash
   npm run build
   firebase deploy --only hosting,firestore
   ```
   `firebase.json` already configures the `dist` directory and SPA fallback rewrite (`** -> /index.html`). No billing upgrade is required.

---

## 5. Backup & Data Portability

- Open **Settings → Data Export & Backup Restoration**.
- Click **Export Full JSON Backup** to download every collection with timestamps and historical records.
- Click **Export History CSV** to open your dated habit, task, and focus logs in Excel or Google Sheets.
- Click **Restore from JSON Backup** to validate schema integrity and safely merge records by ID without creating duplicates or overwriting newer entries.
