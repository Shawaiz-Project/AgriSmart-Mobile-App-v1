# 10 — Testing and Quality

## 1. Quality objective

AgriSmart is release-ready only when its critical farmer, buyer, and admin flows
are reliable across real devices, weak networks, English/Urdu, accessibility
settings, and backend failure modes.

Testing must prove behavior, not only code coverage.

## 2. Quality layers

1. Static analysis.
2. Unit tests.
3. Component tests.
4. Feature integration tests.
5. API contract tests.
6. Local database/migration tests.
7. Offline/sync tests.
8. End-to-end device tests.
9. Accessibility and localization tests.
10. Performance and reliability tests.
11. Security and privacy tests.
12. Release-candidate manual verification.

## 3. Tooling

Recommended:

- TypeScript strict mode.
- ESLint.
- Prettier.
- Jest.
- React Native Testing Library.
- Deterministic fetch/API mocks for unit tests.
- Vitest/Supertest for backend contract tests where already used.
- Maestro for primary mobile E2E flows, or Detox if the team needs deeper
  synchronization/control.
- Real-device development/preview builds.
- Accessibility Scanner/TalkBack and Accessibility Inspector/VoiceOver.
- Performance profiling with React Native/Expo tooling and platform tools.

Choose one primary E2E framework and maintain it consistently.

## 4. Static quality gates

Every pull request MUST pass:

```text
TypeScript typecheck
ESLint
Prettier check
Unit/component tests
API schema/contract tests
Secret scan
Dependency/license policy checks
npx expo install --check
Expo configuration validation
```

Recommended package scripts:

```json
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "format:check": "prettier --check .",
    "test": "jest",
    "test:ci": "jest --runInBand --coverage",
    "expo:check": "npx expo install --check",
    "doctor": "npx expo-doctor"
  }
}
```

## 5. Unit tests

Test pure logic extensively:

- Unit conversions.
- Currency/date/relative-time formatting.
- Localized decimal parsing.
- API error normalization.
- Zod response transformations.
- Query-key factories.
- Route/deep-link parsing.
- Role routing.
- Order action rules.
- Crop growth-duration calculation.
- Weather stale thresholds.
- Market-price percent changes.
- Outbox dependency sorting.
- Retry/backoff calculation.
- Conflict-policy decisions.
- File-size/dimension validation.
- Analytics event redaction.

Unit tests must avoid unnecessary native rendering.

## 6. Component tests

Required components:

- Buttons in loading/disabled states.
- Form fields and error announcements.
- OTP input paste/autofill model.
- Offline banner.
- Sync badge.
- Empty/error states.
- Farm/crop/listing/order cards.
- Quantity control limits.
- Order status timeline.
- Notification row read state.
- AI message states.
- Scan result structured/malformed cases.
- Filter sheets.
- Confirmation sheets.
- Accessible chart summary.

Assertions include:

- Visible output.
- Accessibility role/name/state.
- Keyboard submission.
- RTL layout decisions where testable.
- No duplicate callbacks.

## 7. Feature integration tests

Use mocked API and local repositories to test complete feature states.

### Authentication

- Registration success to OTP.
- Email conflict.
- Login invalid credentials.
- OTP invalid/expired/rate-limited.
- Password reset neutral response.
- Session restore online/offline.
- Access-token expiration and refresh after backend support.
- Logout clears protected data and navigation.

### Farms/crops

- List from cache then network.
- Create/edit validation.
- Save draft offline.
- Queue after backend readiness.
- Ownership/403 handling.
- Farm delete consequence.
- Crop date validation.

### Marketplace/orders

- Pagination and filters.
- Listing unavailable.
- Prevent own-listing order.
- Insufficient stock.
- Duplicate order tap.
- Buyer/seller list separation.
- Allowed status actions.
- Cancellation stock reconciliation after backend fix.

### Scanner

- Permission states.
- Camera/gallery selection.
- Oversized/unsupported image.
- Compression failure.
- Upload progress.
- Provider failure.
- Malformed AI response.
- Persisted history after backend support.

### Notifications

- Unread count.
- Mark read/all read.
- Foreground push.
- Deep-link resolution.
- Invalid/deleted target.

## 8. API contract tests

The mobile Zod schemas and backend responses must be tested together.

Approaches:

- Generate contracts from a complete OpenAPI specification, or
- Run backend integration fixtures and validate responses using shared schemas.

Contract tests must cover:

- Success shapes.
- Validation error shape.
- Request ID.
- Authentication/authorization errors.
- Pagination.
- Numeric string coercion.
- Nullable fields.
- Unknown fields and backward-compatible additions.
- Admin placeholder routes kept out of production UI.

The current OpenAPI file is incomplete and should be expanded before relying on
code generation.

## 9. Database and migration tests

For each SQLite migration:

- Fresh install reaches latest schema.
- Upgrade from every supported production version.
- Interrupted migration recovers safely.
- Drafts and outbox survive.
- Indexes exist.
- Account scoping prevents cross-user reads.
- Cleanup does not delete pending work.
- Database handles malformed/corrupt row defensively.

Repository tests use a temporary database and real SQL transactions.

## 10. Offline and synchronization tests

Critical scenarios:

1. App launches offline with cache.
2. App launches offline without cache.
3. Network drops before request send.
4. Network drops after server commit but before response.
5. Duplicate retry with same idempotency key.
6. Local farm then dependent crop.
7. Conflict with server edit.
8. Server record deleted before local update.
9. Token expires during sync.
10. User logs out with pending work.
11. App is killed while an item is `processing`.
12. Local image missing.
13. Provider returns `429`.
14. Storage becomes full.
15. Clock changes or is inaccurate.

Tests must prove no duplicate records and no false success.

## 11. E2E critical paths

### Farmer

- Install → choose Urdu/English → register → verify → create farm → create crop.
- Sign in → dashboard → weather by city/current location.
- Select crop photo → scan → review result.
- Create marketplace listing after upload support.
- Receive order → confirm → ship → deliver.
- Read notification and open order deep link.
- Work offline with cached farms/crops and save a draft.

### Buyer

- Sign in → browse/search/filter listing → open detail → place order.
- Track status → cancel eligible pending order.
- View prices/trends/weather/AI advisor.

### Admin

- Admin login/MFA after support → dashboard.
- Search user and open detail.
- Moderate listing.
- Review/update order using allowed transition.
- Trigger market sync and inspect log.
- Verify prohibited module/action is hidden or disabled by permission.

### Security/session

- Logout then Back cannot reveal protected route.
- Deep link while logged out returns to target after safe sign-in.
- Wrong-role deep link falls back.
- Revoked session signs out.

## 12. Accessibility tests

Automated checks help but do not replace assistive-technology testing.

Required manual passes:

- VoiceOver.
- TalkBack.
- 200% text scale.
- Reduced motion.
- Dark mode.
- High contrast where available.
- External keyboard focus on tablet/admin.

Verify:

- Logical focus order.
- Accessible names/roles/states.
- Form error announcement.
- Modal focus behavior.
- Chart alternatives.
- No gesture-only actions.
- Touch targets.
- Status not color-only.
- Dynamic text does not clip.

## 13. Localization tests

- All keys exist in English and Urdu.
- No raw translation keys in production.
- No concatenated grammar fragments.
- RTL navigation and layout are correct.
- Mixed LTR content is isolated correctly.
- PKR, dates, percentages, and units format correctly.
- Long Urdu strings do not truncate critical actions.
- Push notification templates exist in supported languages.
- Legal version/effective date is correct.

Use screenshot comparison carefully; allow platform font-rendering differences.

## 14. Device and OS matrix

Final supported versions must be decided from product analytics/store policy.
At minimum, validate:

| Platform | Device class | Priority |
| --- | --- | --- |
| Android | Low/mid-range phone, limited memory | Highest |
| Android | Current mainstream phone | Highest |
| Android | Tablet | Recommended |
| iOS | Current supported iPhone | Highest |
| iOS | Oldest supported iPhone class | High |
| iOS | iPad | Recommended |

Also test:

- Small screen.
- Large screen.
- Notch/dynamic island/cutout.
- Gesture and three-button Android navigation.
- Slow CPU/network.
- Low storage.

## 15. Network matrix

- Good Wi-Fi.
- Cellular.
- High latency.
- Packet loss.
- Offline.
- Captive portal-like reachability mismatch.
- API host unavailable.
- Provider failure behind healthy API.
- Request timeout.
- Rate limiting.

Do not equate “network interface connected” with internet/API reachability.

## 16. Performance targets

Targets must be measured on representative devices.

Recommended initial gates:

- No visible JS thread freeze during normal navigation.
- First usable route appears without waiting for noncritical sync.
- Long lists remain responsive.
- Image capture/preparation does not hold large base64 values in React state.
- Memory returns near baseline after leaving camera/image-heavy screens.
- Pull-to-refresh provides immediate feedback.
- Database queries use indexes and bounded result sets.
- Admin/marketplace lists paginate.

Track:

- Cold start.
- Warm start.
- Time to first interactive screen.
- API latency by endpoint.
- JS/native crashes.
- Android ANRs.
- iOS hangs.
- Memory use during camera and list scrolling.
- Sync completion/failure rate.

## 17. Reliability and chaos tests

Inject:

- Malformed JSON.
- Missing fields.
- Extra fields.
- Slow responses.
- 401/403/404/409/429/500/503.
- Provider malformed AI data.
- Database busy/locked errors.
- File not found.
- Push duplicate delivery.
- Deep-link duplicate open.

The app must fail safely and remain navigable.

## 18. Security and privacy tests

- Search repository and bundle for known secret patterns.
- Inspect SecureStore vs SQLite contents.
- Confirm no token in logs, URLs, analytics, or crash reports.
- Attempt access to another user's IDs.
- Test role escalation and admin permissions.
- Verify super-admin endpoints never expose hashes.
- Upload wrong MIME, oversized, corrupted, and decompression-bomb-like files at
  the backend boundary.
- Verify account switch clears data visibility.
- Inspect notification payloads/previews.
- Test logout/revoke and refresh-token reuse detection.

## 19. Test data

Maintain deterministic fixtures for:

- Farmer, buyer, and each admin role.
- Verified/unverified users.
- Empty and populated farms/crops.
- All crop health states.
- Marketplace categories and inactive listings.
- All order states.
- Read/unread notifications.
- Market-price trend with missing days.
- Weather normal/provider-failure data.
- AI structured and malformed responses.
- RTL/long translation strings.

Never use production personal data in tests.

## 20. CI strategy

Suggested pull-request pipeline:

1. Install with lockfile.
2. Secret scan.
3. Typecheck/lint/format.
4. Unit/component tests.
5. SQLite migration/repository tests.
6. Backend tests and API contract tests.
7. Expo dependency/config checks.
8. Build smoke check where practical.

Main/release pipeline adds:

- Preview builds.
- E2E smoke suite.
- Accessibility smoke checks.
- Production build.
- Artifact/security inspection.
- Store submission only after approval gate.

## 21. Defect severity

| Severity | Definition |
| --- | --- |
| Blocker | Data loss, credential exposure, unauthorized access, duplicate money/stock action, app cannot launch/sign in |
| Critical | Core flow unavailable, frequent crash, offline sync corruption, wrong order state |
| Major | Important feature broken with workaround, serious accessibility/RTL issue |
| Minor | Noncritical visual/content issue |

No blocker or critical defect may remain for release. Accessibility failures that
prevent task completion are release blockers.

## 22. Release test report

Each candidate must record:

- App version/build/runtime/channel.
- Backend version/commit/environment.
- Test device/OS matrix.
- Automated results.
- Manual critical-path results.
- Accessibility/Urdu results.
- Known issues and risk acceptance.
- Crash/performance baseline.
- Security scan status.
- Store configuration status.
- Release decision and approver.

## 23. Definition of done

- Critical paths pass on real Android and iOS devices.
- Offline and duplicate-retry tests pass.
- API schemas match backend.
- English/Urdu/RTL pass.
- Accessibility task completion passes.
- Performance is acceptable on low/mid-range Android.
- No blocker/critical bugs remain.
- No exposed secret or prohibited telemetry remains.
- Production build and update behavior are verified.
