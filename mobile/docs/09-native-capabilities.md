# 09 — Native Capabilities

## 1. Purpose

This document defines how AgriSmart uses native Android and iOS capabilities in
an Expo application. Each capability must have a clear user benefit, contextual
permission request, privacy treatment, fallback, and real-device test plan.

Required production capabilities:

- Camera and photo library.
- Image processing and local file lifecycle.
- Foreground location.
- Remote and local notifications.
- Deep links and universal/app links.
- Sharing.
- Haptics.
- Localization and RTL integration.
- App updates and version awareness.

## 2. Development-build requirement

Use an Expo development build for production implementation and testing. Expo Go
is suitable for early UI exploration, but it is not the release runtime and may
not support the exact native configuration, push credentials, plugins, or
runtime-version behavior required by AgriSmart.

Recommended packages:

```text
expo-dev-client
expo-camera
expo-image-picker
expo-image-manipulator
expo-file-system
expo-location
expo-notifications
expo-device
expo-constants
expo-linking
expo-sharing
expo-haptics
expo-localization
expo-updates
expo-secure-store
expo-sqlite
```

Install SDK-compatible versions with `npx expo install`.

## 3. Permission design

For each permission, the app needs three layers:

1. In-app explanation before the system prompt.
2. System permission request.
3. Denied/permanently denied fallback.

Rules:

- Do not ask on first launch.
- Do not ask for all permissions together.
- Request only when the user invokes the feature.
- Explain the user-visible benefit in plain language.
- Never imply that permission is mandatory when a fallback exists.
- Provide a settings link after permanent denial.
- Store only permission-state metadata needed for UX; the OS remains
  authoritative.

## 4. Camera

### 4.1 Use cases

- Crop disease scan.
- Marketplace listing images.
- Optional profile avatar after backend upload support exists.

### 4.2 Capture flow

1. User chooses Camera.
2. Show rationale if permission has not been decided.
3. Request permission.
4. Render camera preview.
5. Support rear camera by default.
6. Provide flash control where supported.
7. Capture one image.
8. Navigate to preview.
9. Allow retake or use image.
10. Prepare image before upload.

### 4.3 Camera screen rules

- Keep controls inside safe areas.
- Avoid accidental double capture.
- Disable capture while a file is being finalized.
- Restore state after temporary app backgrounding.
- Handle camera unavailability and another-app conflicts.
- Provide a gallery fallback.
- Announce capture and processing states accessibly.

### 4.4 Lifecycle

Stop camera preview and release resources when the screen is not focused. Do not
leave the camera active behind modals or other routes.

## 5. Photo library and image picker

Use the system picker for:

- Selecting crop scan images.
- Selecting up to eight listing images.
- Selecting an avatar when supported.

Requirements:

- Request only the minimum media access needed by the chosen API/platform.
- Respect limited-library access on iOS.
- Validate count, type, dimensions, and size.
- Preserve user ordering for listing galleries.
- Provide remove and reorder actions.
- Avoid keeping picker results only in temporary cache locations.

The app MUST copy selected files needed for drafts/outbox into an app-controlled
location.

## 6. Image processing

Before upload:

- Normalize orientation.
- Resize long edge to a documented target.
- Compress to balance agronomic detail and upload size.
- Preserve enough detail for disease analysis.
- Convert unsupported formats where necessary.
- Strip unnecessary EXIF metadata, especially location.
- Generate thumbnail separately when useful.
- Calculate checksum for retry/reconciliation.

Suggested starting targets, subject to model testing:

| Use | Long edge | Quality | Maximum prepared size |
| --- | ---: | ---: | ---: |
| Disease scan | 1600–2048 px | 80–90% | Below backend 8 MB limit |
| Listing image | 1600 px | 75–85% | Approximately 1–2 MB |
| Avatar | 512 px | 80% | Approximately 500 KB |

Do not use these as diagnostic guarantees. Validate crop-disease model accuracy
against compression settings before finalizing.

## 7. File-system lifecycle

Suggested directories:

```text
DocumentDirectory/
└── users/<userId>/
    ├── drafts/
    ├── outbox/
    ├── scans/
    └── exports/

CacheDirectory/
├── previews/
└── downloads/
```

Rules:

- Durable unsynced files belong under document storage.
- Regenerable previews belong under cache storage.
- File names use opaque UUIDs, not email/crop names.
- Store metadata in SQLite, not in file names.
- Remove orphan files after confirmed cleanup.
- Never expose private files through public file providers without explicit
  share action.

## 8. Foreground location

### 8.1 Use cases

- Weather for current location.
- Optional farm coordinates/map pin.
- Optional marketplace location assistance.

Background location is not required for the first release and MUST not be
requested.

### 8.2 Location flow

1. User taps “Use current location.”
2. Explain use.
3. Request foreground permission.
4. Check services availability.
5. Obtain a suitable accuracy fix with timeout.
6. Show the resolved coordinates/location summary.
7. Let the user confirm before saving to a farm.

### 8.3 Accuracy and fallback

- Weather can use balanced accuracy.
- A farm pin MAY request higher accuracy after explanation.
- City search/manual address remains available.
- Do not continuously track location.
- Cache last selected weather location separately from raw device location.
- Do not send coordinates to analytics.

### 8.4 Error states

- Permission denied.
- Permission blocked.
- Location services disabled.
- Timeout.
- Approximate-only location.
- Provider location not found.
- Offline with cached weather.

## 9. Push notifications

### 9.1 Required architecture

The current backend has stored notifications and SSE, but no remote push-token
registration. Production push requires:

- Expo push service or direct FCM/APNs strategy.
- Device registration endpoint.
- Token refresh/update handling.
- Per-category preferences.
- Server delivery records.
- Deep-link payload validation.
- Logout/unregister behavior.

Recommended server record:

```ts
type PushDevice = {
  id: string;
  userId: string;
  deviceSessionId: string;
  platform: "android" | "ios";
  expoPushToken?: string;
  nativePushToken?: string;
  appVersion: string;
  locale: string;
  timezone: string;
  enabled: boolean;
  lastSeenAt: string;
};
```

### 9.2 Permission timing

Do not request notifications immediately after install. Ask after the user sees a
clear benefit, such as order updates, weather alerts, or market alerts.

Before system prompt:

- Explain categories.
- State that preferences can be changed.
- Offer “Not now.”

### 9.3 Notification categories

- Orders.
- Weather alerts.
- Market alerts.
- Crop scan results.
- Support replies.
- System/security notices.
- Optional product updates.

Transactional/security notices may have different opt-out policy than marketing
notifications, subject to product/legal rules.

### 9.4 Payload

Use minimal payloads:

```json
{
  "type": "order_status_changed",
  "recordId": "uuid",
  "route": "/orders/uuid",
  "notificationId": "uuid"
}
```

Do not include sensitive shipping addresses, AI text, tokens, or full support
messages.

### 9.5 App states

Handle:

- Foreground: update inbox/cache and show an in-app notice when appropriate.
- Background: system notification opens validated route.
- Killed: bootstrap session, validate route, then navigate.
- Logged out: preserve intended route only if safe, sign in, then resolve.
- Wrong role: fall back to safe home and explain unavailable target.

### 9.6 Token lifecycle

- Register only on a real device.
- Update backend when token changes.
- Tie token to device session.
- Disable/unregister on logout.
- Remove invalid tokens after provider feedback.
- Do not assume one token per user.

## 10. Local notifications

Local notifications MAY be used for:

- Draft reminders explicitly scheduled by the user.
- Non-sensitive local reminders.
- Confirmed local completion state where useful.

Do not use local notifications to simulate server order/scan results. A local
notification cannot prove a backend event occurred.

## 11. Foreground live notifications

The current SSE stream may be used during development for live in-app updates,
but not with a JWT query parameter in production.

Preferred production options:

- Push notifications for background/killed delivery.
- Authenticated short-lived stream ticket for foreground SSE.
- Authenticated WebSocket if true bidirectional real-time behavior becomes
  necessary.

Always reconcile by fetching authoritative notification/order data.

## 12. Deep links

Custom scheme:

```text
agrismart://
```

Production should also configure:

- Android App Links.
- iOS Universal Links.

Canonical shared links should use an HTTPS web domain that can open the app or
fall back to a web page/store.

### 12.1 Route validation

Incoming links MUST:

- Match an allowlisted route pattern.
- Parse and validate IDs.
- Discard unknown query parameters.
- Check authentication.
- Check role.
- Fetch/authorize the record.
- Fall back safely when missing or unauthorized.

### 12.2 Deep-link tests

Test every supported route from:

- App closed.
- App backgrounded.
- App foregrounded.
- Logged out.
- Expired token.
- Offline.
- Wrong role.
- Deleted/invalid record.

## 13. Sharing

Supported share outputs:

- Public marketplace listing link.
- Crop scan report summary after privacy review.
- AMIS price snapshot/trend summary.
- Support diagnostic text after user approval.

Rules:

- Use the native share sheet.
- Preview what will be shared.
- Exclude tokens, request bodies, exact coordinates, and private identifiers.
- Private reports should use generated files or sanitized text, not internal API
  URLs.
- Shared listing links should be canonical HTTPS links.

## 14. Haptics

Use sparingly:

- Light selection feedback for filter/segment changes.
- Success feedback only after confirmed mutation.
- Warning/error feedback for consequential failure.
- Capture feedback when a photo is actually taken.

Respect reduced-motion/accessibility preferences and platform conventions.
Haptics never replace visible or spoken feedback.

## 15. Localization and device context

Use device locale only as an initial suggestion. User selection is authoritative.
Capture timezone for correct display and server notification scheduling, but do
not treat timezone as precise location.

Urdu/RTL requires:

- Direction update.
- Mirrored directional icons.
- Correct mixed-direction text.
- Localized notification titles/bodies generated by the backend or selected by
  locale templates.

## 16. App updates

Use `expo-updates`/EAS Update only for changes compatible with the installed
native runtime.

Rules:

- Configure runtime version policy.
- New native module, permission, config plugin, entitlement, or native API change
  requires a new binary.
- Check updates at safe lifecycle points.
- Do not interrupt critical forms or order actions.
- Keep a rollback/recovery strategy.
- Display app version, build, update channel, and runtime version in diagnostics.

Mandatory store updates should be controlled by backend mobile config, not by
assuming EAS Update can replace an incompatible binary.

## 17. Maps

A full interactive map is optional for the first release. Farm coordinates may
be shown through:

- Static coordinate summary.
- Open-in-maps action.
- Optional native map preview after provider/licensing decision.

No map provider secret should be embedded unless explicitly intended as a public
mobile key with proper restrictions.

## 18. Biometric and device security capabilities

Optional biometric app unlock may use a supported Expo/native authentication
module in a development build.

Requirements:

- User opt-in.
- Clear fallback.
- Enrollment-change handling.
- No false claim that biometric unlock reauthenticates the backend.
- High-risk server actions can require recent server authentication.

## 19. Capability test matrix

Test on real devices:

- At least one low/mid-range Android phone.
- A current Android phone.
- A current supported iPhone.
- One older supported iPhone if available.
- Tablet layouts for recommended support.

Scenarios:

- Permission allowed, denied, and blocked.
- Camera unavailable/interrupted.
- Large HEIC/JPEG/PNG image.
- Limited photo-library access.
- Low storage.
- Location timeout/services off.
- Push token refresh.
- Notification open in all app states.
- Deep links with invalid IDs.
- Offline file draft after restart.
- EAS update compatibility and rollback.

## 20. Definition of done

- Permissions are contextual and reversible.
- Camera/gallery flows work on real Android and iOS devices.
- Prepared images meet backend limits and model-quality tests.
- Durable draft files survive restart.
- Location has manual fallback.
- Push registration, preferences, delivery, and deep links work end to end.
- No sensitive data appears in notification payloads or URLs.
- Sharing is sanitized.
- Haptics are accurate and optional.
- Update runtime policy prevents incompatible OTA updates.
