# 15 — Official References

## 1. Reference policy

These are primary official references for implementing the AgriSmart mobile
application. They were reviewed or rechecked against official documentation on
25 July 2026 where current version guidance materially affects the plan.

Version-sensitive rules:

- Confirm the current stable Expo SDK and package compatibility before the first
  scaffold and each upgrade.
- Pin compatible native packages using Expo tooling.
- Upgrade one SDK at a time.
- Use development builds for production native capability work.
- Recheck Apple and Google store/privacy requirements before submission.

## 2. React Native

- React Native home and framework recommendation:  
  https://reactnative.dev/

- Get started with React Native:  
  https://reactnative.dev/docs/environment-setup

- Set up native environment:  
  https://reactnative.dev/docs/set-up-your-environment

- Running on device:  
  https://reactnative.dev/docs/running-on-device

- Accessibility:  
  https://reactnative.dev/docs/accessibility

- AccessibilityInfo:  
  https://reactnative.dev/docs/accessibilityinfo

- AppState:  
  https://reactnative.dev/docs/appstate

- FlatList:  
  https://reactnative.dev/docs/flatlist

- Security guidance:  
  https://reactnative.dev/docs/security

- Upgrading React Native:  
  https://reactnative.dev/docs/upgrading

## 3. Expo framework and SDK

- Expo documentation:  
  https://docs.expo.dev/

- Create an Expo project:  
  https://docs.expo.dev/get-started/create-a-project/

- `create-expo-app`:  
  https://docs.expo.dev/more/create-expo/

- Expo SDK reference:  
  https://docs.expo.dev/versions/latest/

- Upgrade Expo SDK:  
  https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/

- New Architecture guidance:  
  https://docs.expo.dev/guides/new-architecture/

- Permissions:  
  https://docs.expo.dev/guides/permissions/

- Development builds introduction:  
  https://docs.expo.dev/develop/development-builds/introduction/

- Create a development build:  
  https://docs.expo.dev/develop/development-builds/create-a-build/

- Use a development build:  
  https://docs.expo.dev/develop/development-builds/use-development-builds/

- Local app development:  
  https://docs.expo.dev/guides/local-app-development/

## 4. Expo Router and linking

- Expo Router introduction:  
  https://docs.expo.dev/router/introduction/

- Core concepts:  
  https://docs.expo.dev/router/basics/core-concepts/

- Navigation:  
  https://docs.expo.dev/router/basics/navigation/

- Typed routes:  
  https://docs.expo.dev/router/reference/typed-routes/

- Stack navigation:  
  https://docs.expo.dev/router/advanced/stack/

- Authentication:  
  https://docs.expo.dev/router/advanced/authentication/

- Native intent/custom incoming links:  
  https://docs.expo.dev/router/advanced/native-intent/

- Linking overview:  
  https://docs.expo.dev/linking/overview/

- Linking into the app:  
  https://docs.expo.dev/linking/into-your-app/

## 5. Storage and local data

- SecureStore:  
  https://docs.expo.dev/versions/latest/sdk/securestore/

- SQLite:  
  https://docs.expo.dev/versions/latest/sdk/sqlite/

- FileSystem:  
  https://docs.expo.dev/versions/latest/sdk/filesystem/

- Expo data storage overview:  
  https://docs.expo.dev/develop/user-interface/store-data/

- TanStack Query React Native guide:  
  https://tanstack.com/query/latest/docs/framework/react/react-native

- TanStack Query `onlineManager`:  
  https://tanstack.com/query/latest/docs/reference/onlineManager

- TanStack Query `focusManager`:  
  https://tanstack.com/query/latest/docs/reference/focusManager

- TanStack Query persistence overview/plugins:  
  https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient

## 6. Native media and device APIs

- Expo Camera:  
  https://docs.expo.dev/versions/latest/sdk/camera/

- Expo ImagePicker:  
  https://docs.expo.dev/versions/latest/sdk/imagepicker/

- Expo ImageManipulator:  
  https://docs.expo.dev/versions/latest/sdk/imagemanipulator/

- Expo Location:  
  https://docs.expo.dev/versions/latest/sdk/location/

- Expo Notifications:  
  https://docs.expo.dev/versions/latest/sdk/notifications/

- Expo Device:  
  https://docs.expo.dev/versions/latest/sdk/device/

- Expo Constants:  
  https://docs.expo.dev/versions/latest/sdk/constants/

- Expo Localization:  
  https://docs.expo.dev/versions/latest/sdk/localization/

- Expo Haptics:  
  https://docs.expo.dev/versions/latest/sdk/haptics/

- Expo Sharing:  
  https://docs.expo.dev/versions/latest/sdk/sharing/

- Expo Speech:  
  https://docs.expo.dev/versions/latest/sdk/speech/

## 7. EAS build, submit, and update

- EAS Build:  
  https://docs.expo.dev/build/

- Create first build:  
  https://docs.expo.dev/build/setup/

- `eas.json` configuration:  
  https://docs.expo.dev/build/eas-json/

- EAS environment variables:  
  https://docs.expo.dev/eas/environment-variables/

- Build project for app stores:  
  https://docs.expo.dev/deploy/build-project/

- Submit to app stores:  
  https://docs.expo.dev/deploy/submit-to-app-stores/

- Automate submissions:  
  https://docs.expo.dev/build/automate-submissions/

- Expo Updates API:  
  https://docs.expo.dev/versions/latest/sdk/updates/

- Use EAS Update with builds:  
  https://docs.expo.dev/build/updates/

- EAS Update introduction:  
  https://docs.expo.dev/eas-update/introduction/

- Runtime versions:  
  https://docs.expo.dev/eas-update/runtime-versions/

## 8. Testing

- Expo unit testing with Jest:  
  https://docs.expo.dev/develop/unit-testing/

- Expo E2E testing overview:  
  https://docs.expo.dev/eas/workflows/examples/e2e-tests/

- React Native Testing Library:  
  https://callstack.github.io/react-native-testing-library/

- Maestro documentation:  
  https://docs.maestro.dev/

- Detox documentation:  
  https://wix.github.io/Detox/

Only the React Native and Expo links above are platform-vendor documentation;
React Native Testing Library, Maestro, Detox, and TanStack are their respective
project documentation.

## 9. Mobile platform guidance

### Apple

- Apple Developer documentation:  
  https://developer.apple.com/documentation/

- Human Interface Guidelines:  
  https://developer.apple.com/design/human-interface-guidelines/

- Accessibility:  
  https://developer.apple.com/accessibility/

- App Store Review Guidelines:  
  https://developer.apple.com/app-store/review/guidelines/

- App privacy details:  
  https://developer.apple.com/app-store/app-privacy-details/

- Universal Links:  
  https://developer.apple.com/documentation/xcode/supporting-universal-links-in-your-app

- UserNotifications:  
  https://developer.apple.com/documentation/usernotifications

### Android/Google

- Android developers:  
  https://developer.android.com/

- App quality:  
  https://developer.android.com/quality

- Accessibility:  
  https://developer.android.com/guide/topics/ui/accessibility

- Permissions:  
  https://developer.android.com/guide/topics/permissions/overview

- App Links:  
  https://developer.android.com/training/app-links

- Notification permission:  
  https://developer.android.com/develop/ui/views/notifications/notification-permission

- Google Play policy center:  
  https://play.google.com/about/developer-content-policy/

- Google Play data safety:  
  https://support.google.com/googleplay/android-developer/answer/10787469

## 10. Web/API/security standards

- OWASP Mobile Application Security:  
  https://mas.owasp.org/

- OWASP Mobile Application Security Verification Standard:  
  https://mas.owasp.org/MASVS/

- OWASP API Security Top 10:  
  https://owasp.org/API-Security/

- OAuth 2.0 Security Best Current Practice (RFC 9700):  
  https://www.rfc-editor.org/rfc/rfc9700

- JSON Web Token Best Current Practices (RFC 8725):  
  https://www.rfc-editor.org/rfc/rfc8725

- HTTP Semantics (RFC 9110):  
  https://www.rfc-editor.org/rfc/rfc9110

- Idempotency-Key HTTP header specification work should be reviewed at
  implementation time against the current IETF standard/draft and the chosen API
  gateway/framework behavior.

## 11. Backend technology references

- Express:  
  https://expressjs.com/

- PostgreSQL:  
  https://www.postgresql.org/docs/

- Zod:  
  https://zod.dev/

- Node.js:  
  https://nodejs.org/docs/latest/api/

- OpenAPI Specification:  
  https://spec.openapis.org/oas/latest.html

## 12. Project-specific source references

The implementation must also treat these repository paths as authoritative for
current behavior until replaced by reviewed contracts:

```text
backend/src/app.js
backend/src/routes/
backend/src/controllers/
backend/src/admin-routes/
backend/src/middleware/
backend/src/db/schema.sql
backend/src/db/admin-schema.sql
backend/src/services/ai.service.js
backend/src/jobs/marketPriceJob.js
backend/src/repositories/marketPriceRepository.js
frontend/src/lib/api.ts
frontend/src/pages/app/
frontend/src/i18n/
mobile/docs/
```

When documentation and code conflict:

1. Confirm the latest backend contract and migration.
2. Update code and documentation together.
3. Add a regression/contract test.
4. Do not silently make mobile assumptions around money, stock, identity,
   permissions, or offline success.
