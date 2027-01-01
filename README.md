# Wazeer HR · وزير الحلو

**Company** وزير الحلو · **Author** Mr. Hafez Rahim

Wazeer HR is an employee self-service app for Android, iOS, and the web. It supports Arabic with right-to-left layouts, English, and light and dark themes.

## Software requirements specification (SRS)

**[Read the Arabic SRS (PDF)](Wazeer-HR-SRS.pdf)** · **[Download the standalone HTML](https://raw.githubusercontent.com/wazeerelhelw/wazeer-hr/main/Wazeer-HR-SRS.html)**

The specification covers screen actions, frontend and backend responsibilities, data models, API contracts, sessions, and acceptance criteria. Open the downloaded HTML in a browser. The SRS describes the intended production system. The included Node.js API and offline build are for demonstration and development.

## What you can try

| Area | Workflow |
| --- | --- |
| Attendance | Check in and out once per day, review monthly history, and test assigned work locations. |
| Requests | Submit leave, permission, or loan requests. Filter by status and review decisions. |
| Tasks | View assigned work, change status, and add notes to a timestamped activity history. |
| Notifications | Read company announcements and request updates. HR can publish announcements. |
| Profile | Review contact details, department, branch, manager, and leave balance. |

## Run locally

Use Node.js 22.14.0 and npm. The app uses Expo SDK 54, React Native 0.81, and TypeScript. The local API uses Node's built-in SQLite module.

From the repository root, install dependencies and start the API.

~~~sh
npm ci
npm run api
~~~

In a second terminal, start the web app.

~~~sh
npm start -- --web --port 8081
~~~

Open [localhost:8081](http://localhost:8081). On first startup the API generates passwords for the **employee**, **manager**, and **hr** accounts. Sign in with one of those usernames and its password from **demo-logins.txt**.

| Platform | Folder containing demo-logins.txt and local.sqlite |
| --- | --- |
| Windows | %LOCALAPPDATA%\WazeerHR |
| macOS and Linux | ~/WazeerHR |

### Configure attendance

Create a local **locations.json** in the project root before testing attendance. For unrestricted demo accounts, use this configuration.

~~~json
{
  "sites": {},
  "assignments": {}
}
~~~

For location checks, copy [locations.example.json](locations.example.json) to **locations.json** instead. Replace the sample coordinates and radii (meters) with your test sites. An assigned employee can check in at one permitted site and check out at another. Test restricted attendance on a native device because the browser lacks the required mock-location signal. Missing or invalid configuration can block attendance.

### Native development

The API listens on 127.0.0.1 port 4100. The Android emulator uses 10.0.2.2 to reach the host. The iOS simulator uses 127.0.0.1. For a physical device, use the offline demo or set EXPO_PUBLIC_API_URL to a reachable development endpoint. Changing the client URL alone cannot expose a loopback-only API.

- **Android** — Install JDK 17 and the Android SDK, then run **npm run android**. The minimum Android API level is 24.
- **iOS** — On macOS with Xcode installed, run **npm run ios**.

The Android project expects a local debug signing key. If android/app/debug.keystore is missing on a fresh clone, generate a development key from the project root.

~~~sh
keytool -genkeypair -keystore android/app/debug.keystore -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
~~~

Keep the same key for updates to an existing installation.

## Offline Android demo

On Windows, start the API once to generate the three demo accounts. With the Android SDK in %LOCALAPPDATA%\Android\Sdk and the debug key in place, run the build script in PowerShell.

~~~powershell
.\build-demo.ps1
~~~

Install **Wazeer-HR-Demo.apk** on an ARM Android device. The employee login is prefilled. Submit a request, sign out, then switch to the manager or HR account on the same device to review it.

**Use disposable demo credentials only.** The script embeds the demo logins in the APK. Offline data stays on that device and does not sync to the API. Keep real employee records and production credentials out of this build.

## Checks

~~~sh
npm run check
node --experimental-strip-types --test api.test.mjs arabic.test.mjs model.test.mjs
~~~

## Code guide

| Files | Responsibility |
| --- | --- |
| [App.tsx](App.tsx), [Session.tsx](Session.tsx) | Navigation, sign-in, session state, and API calls |
| [Appearance.tsx](Appearance.tsx), [arabic.ts](arabic.ts) | Themes, language, and layout direction |
| [model.ts](model.ts), [geofence.ts](geofence.ts) | Business rules and location validation |
| [server.mjs](server.mjs), [Demo.ts](Demo.ts) | Local HTTP API and offline data provider |
| [srs.cjs](srs.cjs) | Arabic specification source |
