# 11 — Build, Release, and Operations

## 1. Baseline decision

Use Expo SDK 57 with Expo Router and development builds for the production
implementation, subject to confirming compatibility when scaffolding. On 25 July
2026, official Expo documentation described SDK 57 as the current transition
target and recommended the explicit SDK 57 template for a new development-build
project.

Do not select an older SDK only because a locally installed Expo Go version is
more convenient. Production-native capability testing should use a project
specific development build.

## 2. Project creation

From the repository root, after retaining `mobile/docs/`:

```bash
npx create-expo-app@latest mobile-app --template default@sdk-57
```

Then move/merge the generated app into `mobile/` while preserving this
`mobile/docs/` directory, or scaffold in a temporary directory and copy the
configuration/source folders deliberately.

Recommended final root:

```text
mobile/
├── app.config.ts
├── eas.json
├── package.json
├── package-lock.json
├── tsconfig.json
├── assets/
├── docs/
├── src/
└── scripts/
```

Use one package manager and commit its lockfile.

## 3. Application identity

Decide before first distributed build:

- Display name.
- Expo project slug.
- Android package ID, for example `com.example.agrismart`.
- iOS bundle identifier, matching organizational ownership.
- URL scheme: `agrismart`.
- Associated web domain for App Links/Universal Links.
- App icon, adaptive icon, splash, notification icon.
- Privacy policy and support URLs.

Changing package/bundle IDs after store setup creates operational complications;
treat them as durable identifiers.

## 4. Dynamic app configuration

Use `app.config.ts` to select safe environment-specific values.

Example structure:

```ts
import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const appEnv = process.env.APP_ENV ?? "development";
  const isProd = appEnv === "production";
  const isPreview = appEnv === "preview";

  return {
    ...config,
    name: isProd ? "AgriSmart" : isPreview ? "AgriSmart Preview" : "AgriSmart Dev",
    slug: "agrismart-mobile",
    scheme: "agrismart",
    version: "1.0.0",
    orientation: "default",
    userInterfaceStyle: "automatic",
    runtimeVersion: { policy: "appVersion" },
    updates: {
      enabled: true,
      checkAutomatically: "ON_LOAD",
      fallbackToCacheTimeout: 0,
    },
    ios: {
      bundleIdentifier: isProd
        ? "com.organization.agrismart"
        : `com.organization.agrismart.${appEnv}`,
      supportsTablet: true,
    },
    android: {
      package: isProd
        ? "com.organization.agrismart"
        : `com.organization.agrismart.${appEnv}`,
      adaptiveIcon: {
        foregroundImage: "./assets/icons/adaptive-foreground.png",
        backgroundColor: "#F7F8F3",
      },
    },
    extra: {
      appEnv,
      apiUrl: process.env.EXPO_PUBLIC_API_URL,
      eas: { projectId: process.env.EAS_PROJECT_ID },
    },
    plugins: [
      "expo-router",
      "expo-secure-store",
      "expo-sqlite",
      ["expo-camera", { cameraPermission: "Allow AgriSmart to photograph crops and listing items." }],
      ["expo-image-picker", { photosPermission: "Allow AgriSmart to select crop and listing photos." }],
      ["expo-location", { locationWhenInUsePermission: "Allow AgriSmart to use your location for weather and farm coordinates." }],
      "expo-notifications"
    ],
  };
};
```

Permission wording must be finalized with product/legal review and localized
where platform configuration supports it.

## 5. Environment model

Use:

- Development.
- Preview/staging.
- Production.

Environment-safe client values:

```text
APP_ENV
EXPO_PUBLIC_API_URL
EXPO_PUBLIC_OBSERVABILITY_DSN
EXPO_PUBLIC_FEATURE_CONFIG_URL
EAS_PROJECT_ID
```

Provider/database/JWT/SMTP secrets remain backend-only.

Recommended API examples:

```text
Development: http://10.0.2.2:5000/api/v1 or LAN HTTPS dev host
Preview:     https://api-preview.example.com/api/v1
Production:  https://api.example.com/api/v1
```

`localhost` on a physical device refers to the device, not the developer
computer. Use LAN/tunnel/dev backend configuration intentionally.

## 6. EAS build profiles

Example `eas.json`:

```json
{
  "cli": {
    "version": ">= 17.0.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "channel": "development",
      "environment": "development"
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview",
      "environment": "preview"
    },
    "production": {
      "channel": "production",
      "environment": "production",
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

Validate the current EAS schema before use. Pinning a CLI range is optional but
helps build reproducibility.

## 7. Development workflow

Initial commands:

```bash
npm install
npx expo install --check
npx expo-doctor
npx expo start --dev-client
```

Development build:

```bash
eas build --profile development --platform android
eas build --profile development --platform ios
```

Local native compile where supported:

```bash
npx expo run:android
npx expo run:ios
```

Windows developers can build/run Android locally. Local iOS compilation requires
macOS/Xcode; EAS cloud builds can create iOS artifacts with appropriate Apple
credentials.

## 8. Versioning

Track separately:

- Marketing/app version, for example `1.2.0`.
- Android version code.
- iOS build number.
- Runtime version.
- EAS update channel/branch.
- Backend API version.

Use semantic product versions deliberately. Native config/dependency changes
require a binary release and compatible runtime increment.

## 9. Build reproducibility

- Commit package lockfile.
- Pin Expo-compatible native packages.
- Use a supported Node version in CI/EAS.
- Avoid unreviewed postinstall scripts.
- Record EAS build ID and source commit.
- Generate build from clean checkout.
- Ensure environment selection is explicit.
- Keep development-only assets, keys, and menus out of production.
- Run `expo-doctor` and dependency checks before release.

## 10. Signing credentials

- Protect Expo/EAS account with MFA.
- Protect Apple Developer and Google Play accounts with MFA and least privilege.
- Use EAS-managed credentials or organization-managed credentials according to
  policy.
- Never commit keystores, certificates, private keys, or provisioning profiles.
- Document ownership and recovery contacts internally.
- Rotate credentials when personnel/access changes warrant it.

## 11. Push notification credentials

Android:

- Configure Firebase project and FCM credentials.
- Keep service-account material as build/server secrets.
- Restrict environment projects appropriately.

Apple:

- Configure APNs authentication key/certificate through supported EAS/Apple
  process.
- Ensure bundle ID and entitlements match.

Test push separately for development, preview, and production. Tokens are
project/environment-specific and must not be mixed.

## 12. EAS Update policy

Allowed OTA update content:

- JavaScript/TypeScript logic compatible with native runtime.
- Styling.
- Translations.
- Images/assets supported by current binary.
- Feature flags and non-native fixes.

Requires new binary:

- New/removed native library.
- Permission or entitlement change.
- Config plugin/native configuration change.
- Native API contract change.
- Push/deep-link capability change that alters native configuration.

Release flow:

1. Publish to preview channel.
2. Verify on production-like binaries.
3. Promote/publish to production.
4. Monitor crash/error metrics.
5. Roll back or republish known-good update if needed.

Do not publish incompatible JavaScript to an older runtime.

## 13. Backend deployment dependency

Mobile release requires a compatible backend deployment.

Maintain a compatibility matrix:

| Mobile version | Minimum API capability | Backend version |
| --- | --- | --- |
| 1.0.x | Auth refresh, push, uploads, scan history, idempotency | To be assigned |

Deploy backward-compatible backend changes before or with mobile rollout.
Feature flags should hide mobile features until server capabilities are live.

## 14. Store preparation

Required assets/content:

- App name/subtitle/short description.
- Full description.
- App icon.
- Phone screenshots in English and Urdu where appropriate.
- Tablet screenshots if tablet support is declared.
- Privacy policy URL.
- Support URL/contact.
- Category and age/content rating.
- Data safety/privacy declarations.
- Permission explanations.
- Account deletion instructions if accounts can be created.
- Review/demo credentials for protected review flows where allowed.

Store declarations must match actual analytics, location, image, AI, and account
data flows.

## 15. Internal distribution and staged rollout

Channels:

- Development builds for engineers.
- Preview/internal distribution for QA and stakeholders.
- Closed/internal store testing.
- Staged production rollout.

Recommended rollout gates:

- Backend readiness complete.
- Security review complete.
- Critical E2E pass.
- Crash-free preview baseline acceptable.
- Push/deep links verified.
- Urdu/RTL and accessibility verified.
- Support runbook ready.

Use staged rollout to limit impact. Define pause/rollback criteria before launch.

## 16. Observability

Collect privacy-safe:

- Crash and native exception.
- JS unhandled error.
- App start and screen performance.
- API endpoint template/status/latency/request ID.
- Offline outbox state/failure category.
- Push registration/delivery/open aggregate.
- App version/build/runtime/channel/environment.

Do not collect prohibited sensitive fields listed in the security document.

Operational dashboards SHOULD include:

- Crash-free sessions.
- Android ANR rate.
- iOS hang rate.
- Authentication failure distribution.
- API error/latency by endpoint.
- Sync queue age and failure rate.
- Push invalid-token rate.
- Scan provider failure/malformed response rate.
- Version adoption and minimum-version exposure.

## 17. Mobile configuration endpoint

Recommended backend endpoint:

```text
GET /api/v1/mobile/config?platform=android&version=1.0.0&build=100
```

Response:

```json
{
  "ok": true,
  "data": {
    "minimumSupportedVersion": "1.0.0",
    "recommendedVersion": "1.0.1",
    "maintenance": false,
    "maintenanceMessage": null,
    "features": {
      "push": true,
      "scanHistory": true,
      "offlineMutations": true,
      "subscriptions": false
    },
    "legal": {
      "privacyVersion": "2026-07-25",
      "termsVersion": "2026-07-25"
    }
  }
}
```

Mandatory update logic must allow emergency bypass/recovery and should not trap a
user offline without an explanatory route.

## 18. Operations runbooks

Maintain runbooks for:

- API outage.
- AI provider outage.
- Weather provider outage.
- AMIS sync failure/stale data.
- Push delivery failure.
- EAS Update rollback.
- Bad binary release.
- Credential leak.
- Database incident.
- Elevated authentication failures.
- Offline sync duplication/conflict incident.
- App-store rejection.

Each runbook records owner, detection, containment, communication, recovery,
validation, and post-incident follow-up.

## 19. Customer support diagnostics

The Help screen may expose copyable:

- App version/build.
- Platform/OS.
- Environment label for non-production.
- Last request ID.
- Last sync time and safe failure kind.
- Push permission/registration state without token.
- Database schema version.
- Update channel/runtime version.

Never include secrets or private payloads.

## 20. Release checklist

### Code and quality

- Clean working tree/source commit recorded.
- Typecheck/lint/tests pass.
- Expo dependency/config checks pass.
- E2E/accessibility/Urdu pass.
- No blocker/critical defect.

### Security

- Secret scan clean.
- Exposed legacy credentials rotated.
- Production environment verified.
- No debug/admin bypass.
- Privacy declarations current.

### Backend

- Compatible version deployed.
- Migrations complete.
- Mobile config correct.
- Push/upload/idempotency operational.
- Monitoring and rollback ready.

### Native

- Camera/gallery/location tested.
- Push tested in production credentials.
- Deep links/App Links/Universal Links tested.
- Signing and bundle/package IDs correct.
- Runtime version correct.

### Stores

- Metadata/screenshots complete.
- Review credentials/instructions prepared.
- Data safety/privacy forms complete.
- Build uploaded and selected.
- Staged rollout configured.

## 21. Definition of done

- Development, preview, and production builds are reproducible.
- Android and iOS signing is controlled and recoverable.
- Store-ready binaries pass real-device tests.
- OTA update policy prevents native incompatibility.
- Observability is privacy-safe and operational.
- Backend/mobile compatibility is documented.
- Support and incident runbooks exist.
- Staged rollout and rollback procedures are verified.
