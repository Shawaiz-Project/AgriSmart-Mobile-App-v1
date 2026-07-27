# 04 — Feature Requirements

## 1. Purpose

This document converts the product scope and screen inventory into implementable
requirements for the AgriSmart Expo application. It defines required behavior,
state handling, validation, permissions, offline expectations, and feature-level
completion criteria.

The existing Express backend remains authoritative for identity, authorization,
stock, orders, admin privileges, market data, and all other server business
rules. The mobile client may validate early for usability, but it must never
assume that a locally valid action is accepted until the backend confirms it.

## 2. Requirement language

- **MUST** — required for production release.
- **SHOULD** — expected unless a documented technical constraint prevents it.
- **MAY** — optional enhancement.
- **CURRENT** — supported by the present backend.
- **BACKEND GAP** — requires backend work before production completion.
- **PHASED** — screen may ship read-only or hidden until the backend contract is
  complete.

## 3. Cross-feature requirements

Every network-backed feature MUST implement these states independently:

1. First load.
2. Pull-to-refresh or explicit refresh.
3. Populated online state.
4. Empty state.
5. Cached offline state.
6. Stale cached state with last-sync time.
7. Validation failure.
8. Authentication expiration.
9. Authorization failure.
10. Rate-limit or temporary provider failure.
11. Permanent server failure.
12. Queued offline mutation where supported.
13. Sync conflict requiring user action.

General behavior:

- Duplicate submissions MUST be prevented.
- Destructive actions MUST require explicit confirmation.
- A request cancellation caused by leaving a screen MUST not show as an error.
- Server `requestId` values MUST be available under support details.
- User-facing text MUST be localized in English and Urdu.
- Localized dates, times, units, and currency MUST be used consistently.
- Lists MUST preserve scroll position when returning from a detail screen.
- Forms with unsaved changes MUST warn before dismissal.
- All touch targets MUST be accessible and labeled.
- No feature may expose tokens, OTP values, provider keys, or private request
  payloads through logs or analytics.

## 4. Authentication and account lifecycle

### 4.1 Welcome and onboarding

The app MUST:

- Show the brand, a concise value statement, language selection, sign-in, and
  create-account actions.
- Work without network access.
- Avoid permission prompts before a user reaches the related feature.
- Remember the selected language immediately.
- Support skipping any optional feature tour.

### 4.2 Registration

Required fields:

- Full name.
- Email address.
- Password.
- Confirm password.
- Role: farmer or buyer.
- Acceptance of terms and privacy policy.

Validation:

- Name: 2–80 characters to match the current API.
- Email: valid normalized email.
- Password: minimum six characters under the current API; the backend SHOULD be
  strengthened before production to require a modern password policy.
- Confirm password: exact local match.
- Role: only `farmer` or `buyer`.

Behavior:

- Registration success MUST route to OTP verification.
- Only the pending email and non-sensitive registration context may be stored.
- A `409` email conflict MUST be explained without discarding entered values.
- A failed OTP email delivery MUST not be represented as successful delivery.

Current backend: `POST /api/v1/auth/register` creates the account and issues a
registration OTP.

### 4.3 Email/password login

The app MUST:

- Use email keyboard hints and password autofill metadata.
- Offer password visibility control.
- Distinguish invalid credentials, offline state, rate limiting, and server
  failure.
- Store the returned token only after validating the response structure.
- Immediately call the appropriate session endpoint before opening protected
  navigation when session trust is uncertain.

Current limitation: the backend returns one bearer JWT and has no refresh-token
or device-session workflow. Production completion depends on the requirements in
`08-auth-security-and-privacy.md` and `13-backend-mobile-readiness.md`.

### 4.4 OTP login and verification

The verification experience MUST:

- Render six visual cells backed by one accessible input.
- Accept paste and OS one-time-code autofill.
- Use a numeric keyboard.
- Display expiration and resend cooldown.
- Clear the current error when the code changes.
- Prevent repeated verify/resend requests.
- Announce success and errors to screen readers.

Security behavior:

- Never log the code.
- Clear the code after success, expiration, sign-out, or app reset.
- Treat `429` as an attempt lockout and present the retry guidance supplied by
  the backend.

### 4.5 Forgot and reset password

The forgot-password screen MUST always show a neutral result that does not reveal
whether an account exists.

The reset flow MUST accept:

- Email.
- Six-digit reset code.
- New password.
- Password confirmation.

After reset, the app MUST clear temporary reset data and return to login. Existing
sessions SHOULD be revoked by the backend once device sessions are implemented.

### 4.6 Session restore and logout

On startup, the app MUST:

1. Load the token from SecureStore.
2. Load only non-sensitive cached session metadata from SQLite.
3. Check connectivity.
4. Validate the token using `/auth/me` or `/admin/auth/me` when online.
5. Enter cached read-only mode when offline and the last verified session is
   still within the local offline-access policy.
6. Route by the role returned by the server.

Logout MUST:

- Request backend logout when online.
- Delete tokens and device-session identifiers from SecureStore.
- Clear protected query memory.
- stop notification streams.
- Remove or logically detach user-specific cached data.
- Reset navigation history so protected screens cannot be revealed by Back.

## 5. Home dashboard

The farmer/buyer dashboard MUST aggregate:

- Greeting and profile location.
- Offline/stale status.
- Current weather summary.
- Farm total.
- Crop total.
- Active listing total.
- Unread notification total.
- Recent orders.
- Quick actions.
- Recent farms and selected crop-health summary.
- Top market-price snapshots.

Current backend dashboard data includes only farm count, crop count, active
listing count, unread notification count, and up to five recent orders. Weather,
farms, crop health, and market prices require parallel calls and local
composition.

Requirements:

- Dashboard cards MUST be independently resilient; one provider failure must not
  blank the entire dashboard.
- Pull-to-refresh MUST refresh all visible modules.
- Cached values MUST display last-updated metadata.
- Placeholder numbers MUST never be presented as production facts.
- Quick actions MUST adapt to role and permissions.

## 6. Farms

### 6.1 Farm list

The app MUST:

- Load the authenticated user's farms.
- Support local search by name and address.
- Use pagination as supported by the backend.
- Display name, area, soil, irrigation, crop count when available, and sync
  state.
- Offer create, open, edit, and delete actions.
- Show an explanatory empty state.

The current list endpoint does not include crop counts. The client may derive
counts from cached crop data, but MUST label them as unavailable until crops are
loaded.

### 6.2 Create and edit farm

Fields:

- Name: required, 2–120 characters.
- Area: required, 0–1,000,000 acres at the API boundary.
- Soil type: optional, up to 80 characters.
- Irrigation type: optional, up to 80 characters.
- Latitude: optional, valid range -90 to 90.
- Longitude: optional, valid range -180 to 180.
- Address: optional, up to 255 characters.

The UI MAY display locally preferred units, but MUST convert and submit
`area_acres` exactly as expected by the backend.

Offline behavior:

- New and edited farms MAY be saved as drafts offline.
- A production offline mutation requires outbox support, a client mutation ID,
  and backend idempotency.
- Until that backend contract exists, offline forms MUST say “Saved as draft,”
  not “Farm created.”

### 6.3 Farm detail and deletion

- The farm detail endpoint MUST be called with an authenticated owner session.
- Associated crops are loaded separately using `/crops?farmId=`.
- Delete MUST explain that associated crops are removed by database cascade.
- Offline deletion MUST not be offered until conflict-safe sync is implemented.

## 7. Crops

### 7.1 Crop list and filters

The app MUST support:

- All crops for the authenticated farmer.
- Filter by farm.
- Filter by `good`, `moderate`, or `poor` health.
- Local search by crop name and variety.
- Sort by creation, sowing, or expected harvest date.

Current backend filtering supports only `farmId`; health and search are client-side
unless new query parameters are added.

### 7.2 Create and edit crop

Fields:

- Farm ID: required UUID owned by the user.
- Name: required, 1–120 characters.
- Variety: optional, up to 120 characters.
- Sowing date: optional.
- Expected harvest date: optional.
- Health status: `good`, `moderate`, or `poor`.
- Notes: optional, up to 1,000 characters.

Rules:

- Expected harvest SHOULD not precede sowing date; enforce locally and add a
  backend validation rule.
- Crop creation MUST fail safely when the selected farm was deleted elsewhere.
- Crop edit MUST preserve fields not changed by the user.
- Crop deletion MUST require confirmation.

Current backend gap: `PUT /crops/:id` does not run the declared Zod schema in the
route. Mobile validation is required for usability, but backend validation must
also be corrected.

## 8. Crop disease scanner

### 8.1 Permission and capture

The scanner MUST:

- Explain why camera or photo-library access is needed before requesting it.
- Request permissions only after the user chooses Camera or Gallery.
- Provide a settings link after permanent denial.
- Allow retake, crop selection, and removal before upload.
- Avoid retaining images longer than necessary without user consent.

### 8.2 Image preparation

Before upload:

- Correct orientation.
- Resize to a documented maximum dimension.
- Compress to a practical quality target.
- Validate supported MIME type.
- Reject files above the backend's current 8 MB limit after processing.
- Avoid base64 in React component state.

### 8.3 Analysis and results

Current endpoint: `POST /api/v1/ai/scan` with multipart field `image`.

The result UI MUST tolerate both the expected structured object and an invalid
provider response. Expected fields:

- Crop.
- Disease.
- Severity: low, medium, or high.
- Confidence: 0–1.
- Symptoms.
- Treatment.
- Prevention.

The UI MUST:

- State that AI output is advisory, not a guaranteed diagnosis.
- Avoid unsafe pesticide dosing not supported by the response and approved
  content policy.
- Encourage local agricultural or plant-health expertise for severe cases.
- Display provider-unavailable and malformed-response states.

BACKEND GAP:

- Scan reports and image references are not persisted.
- No scan ID or history endpoint exists.
- No crop linkage is accepted.
- No asynchronous processing/status endpoint exists.
- No object-storage lifecycle exists.

The history and deep-link requirements are blocked until these are added.

## 9. Weather

The weather feature MUST support:

- Current location after explicit permission.
- Search by city.
- Current conditions.
- Feels-like temperature.
- Humidity, pressure, wind, cloud cover, sunrise, and sunset.
- Hourly strip.
- Five-day forecast.
- Cached last result per location.
- Manual refresh.
- Metric/imperial display conversion.

Current endpoint supports either `lat` and `lng` or `q`, plus a `units` query.
The mobile client SHOULD request metric data and perform presentation conversion
locally until the backend's response field naming and wind conversion are fixed.

Offline behavior:

- Show the latest cached forecast with age.
- Do not show an old forecast as current without a stale warning.
- A configurable freshness threshold SHOULD be 30 minutes for current conditions
  and six hours for daily forecast display.

## 10. AMIS market prices and analytics

### 10.1 Latest prices

The app MUST support:

- City and crop selectors.
- Latest records.
- Market name.
- Minimum, maximum, and average price.
- Unit and date.
- Previous average and percent change when returned.
- Source and stale/cache metadata.

### 10.2 Trends

The trend screen MUST:

- Require city and crop.
- Support a 2–365 day query range.
- Plot an accessible line chart.
- Provide an equivalent text/table summary.
- Explain missing days rather than interpolating factual prices.

### 10.3 Offline and sync

- Price records SHOULD be cached by city, crop, market, and date.
- Cached lists SHOULD remain usable offline.
- Manual admin synchronization is a server operation and MUST not be confused
  with local mobile cache refresh.

## 11. Marketplace

### 11.1 Browsing

Marketplace browsing MUST support:

- Search title/description.
- Category filter.
- Minimum and maximum price.
- Pagination.
- Refresh.
- Empty and error states.
- Listing detail.

Current public endpoints permit unauthenticated browse and detail. The mobile app
may support public deep links, but placing an order requires authentication.

### 11.2 Listing detail

Display:

- Images.
- Title and category.
- Description.
- Price per unit.
- Available quantity.
- Unit.
- Seller name.
- Location.
- Active/availability state.

Privacy requirement: seller email returned by the current detail endpoint MUST
not be displayed by default and SHOULD be removed from the public backend
response.

Ordering rules:

- The app MUST prevent ordering one's own listing before submission.
- Quantity MUST be positive and no greater than the latest displayed stock, but
  the backend remains authoritative.
- Total is a preview; final server total is authoritative.

### 11.3 Create and edit listing

Fields:

- Title: 2–160 characters.
- Category: crop, seed, fertilizer, equipment, or other.
- Description: up to 2,000 characters.
- Price per unit: non-negative.
- Unit: 1–20 characters.
- Quantity: non-negative.
- Location: up to 200 characters.
- Up to eight images.
- Active state on edit.

BACKEND GAP: the API accepts only public image URLs. Production mobile creation
requires authenticated multipart or signed object-storage upload endpoints,
image validation, and deletion lifecycle.

## 12. Orders

### 12.1 Create order

Required request fields:

- Listing UUID.
- Positive quantity.
- Shipping address, 5–500 characters.

The client MUST:

- Refresh listing data before final confirmation when practical.
- Display quantity, unit price, and total preview.
- Prevent duplicate taps.
- Use an idempotency key once supported.
- Reconcile the server-created order and updated listing stock.

Offline order creation MUST remain blocked until backend idempotency and stock
conflict handling are complete.

### 12.2 Buying and selling lists

The app MUST provide separate buyer and seller segments using `role=buyer` and
`role=seller`.

Each card displays:

- Listing title.
- Quantity and unit.
- Total amount.
- Status.
- Created time.
- Next permitted action.

### 12.3 Status transitions

Database states:

- pending.
- confirmed.
- shipped.
- delivered.
- cancelled.

Intended actor rules:

- Buyer or seller may cancel only a pending order.
- Seller confirms.
- Seller marks shipped.
- Seller marks delivered.

The current backend does not enforce a full transition graph and does not restore
stock when a pending order is cancelled. Mobile controls MUST show only intended
transitions, but backend fixes are release blockers.

## 13. Notifications

The in-app inbox MUST support:

- Up to the current server limit of 100 records.
- Unread/all filtering locally.
- Type icon and localized label.
- Relative and absolute time.
- Mark read on open.
- Mark all read.
- Pull-to-refresh.
- Safe deep-link resolution.

Foreground live updates MAY use the current SSE stream during development.
Production mobile notifications require remote push registration and delivery.

Security requirement: the current SSE endpoint accepts JWT in a query string.
The production app MUST not rely on this pattern because URLs may be logged.
Use a short-lived stream ticket, cookie-bound web stream, authenticated WebSocket,
or push notifications.

## 14. AI agricultural advisor

The advisor MUST call only the backend AI endpoint.

Features:

- Local conversation history per signed-in user.
- Suggested agricultural prompts.
- Multiline input.
- Send, cancel, retry, and copy.
- Clear local history.
- Provider error and rate-limit states.
- Optional voice input/output only after explicit enablement.

Limits matching the current API:

- Message: 1–2,000 characters.
- History entries: user or assistant roles.

Privacy:

- The UI MUST explain that submitted messages are processed by the configured AI
  provider through the backend.
- Do not silently upload local files, images, contacts, or location.
- Do not include tokens or profile fields in prompts unless necessary and
  disclosed.

The direct Gemini call and embedded API key in the current web
`AIAssistant.tsx` MUST NOT be copied to mobile.

## 15. Analytics

User analytics SHOULD combine:

- 30-day AMIS trend.
- Five-day weather trend.
- Crop-health distribution.
- Farm/crop totals.
- Order summaries.

Requirements:

- Charts MUST have accessible text summaries.
- Missing records MUST not be converted into invented values.
- Derived calculations MUST be labeled as app-calculated.
- Date ranges, filters, and source timestamps MUST be visible.

Current backend does not expose a dedicated farmer/buyer analytics endpoint;
this screen is composed from existing feature APIs.

## 16. Profile

The profile screen MUST display:

- Avatar.
- Name.
- Email, read-only.
- Phone.
- Language.
- State.
- District.
- Village.
- Role.
- Email verification state.

Editable fields match `PATCH /api/v1/users/me`.

BACKEND GAP: avatar upload is not implemented; only `avatar_url` is accepted.
The app SHOULD hide upload controls until a secure upload endpoint exists or use
an explicitly documented URL workflow for development only.

## 17. Settings

Settings MUST include:

- Theme: light, dark, system.
- Language: English, Urdu.
- Units: metric, imperial.
- Notification status and categories when supported.
- Voice assistant opt-in.
- Offline cache status and pending operations.
- Optional biometric app unlock.
- Cache clear.
- Privacy and terms.
- Support diagnostics.
- App version and build.

Rules:

- Theme, language, and unit settings are local-first.
- Language SHOULD also synchronize to the profile when online.
- Notification toggles MUST reflect OS permission and server preference
  separately.
- Clearing cache MUST not delete SecureStore tokens unless the user selects a
  full sign-out/reset operation.

## 18. Subscription

The current backend contains subscription tables and admin read endpoints, but
there is no farmer/buyer subscription API or app-store purchase flow.

First-release behavior MAY include:

- Static or server-configured plan comparison.
- Current plan only when a reliable endpoint exists.
- Contact/upgrade interest action.

The app MUST NOT claim that a purchase, renewal, restore, or cancellation was
completed without a real billing and backend entitlement workflow.

## 19. Help and support

Required first-release support:

- Searchable bundled FAQs.
- Email/contact entry.
- Copyable app version, build, environment, and request ID.
- Privacy-safe diagnostics with user approval.

BACKEND GAP:

- Admin can list support tickets, but users cannot create/read/reply to their
  tickets through current endpoints.
- Ticket detail and reply APIs are absent.

Until fixed, the mobile help screen MUST not show nonfunctional ticket controls.

## 20. Administrative features

### 20.1 Role gate

Admin navigation is available only after the backend confirms one of:

- admin.
- super_admin.
- moderator.
- support.
- analyst.

Local role state is never sufficient authorization.

### 20.2 Admin dashboard

Display current server metrics and visibly label known proxies/placeholders:

- `totalExperts` is currently hardcoded to zero.
- `activeUsers` is currently estimated as 80% of total users.
- disease reports are proxied through notification titles.
- buyer count is derived from all non-farmer users and is inaccurate when admin
  roles exist.

These metrics MUST be labeled approximate or hidden until corrected.

### 20.3 Users

Required:

- Search.
- Role filter.
- Verification filter.
- Pagination.
- Detail.
- Delete with strong confirmation and role permission.

Current blocker: admin user queries reference a `country` column that does not
exist in the provided schema. Backend correction is required.

### 20.4 Farms and crops

- Paginated list with owner identity.
- Search.
- Detail from returned list data or a new detail endpoint.
- Delete with audit reason/confirmation.

Current admin APIs provide list and delete but no single-record detail endpoints
for farms/crops.

### 20.5 Listing moderation

- Search, category, and active-state filters.
- Toggle active state.
- Delete.
- Show audit result.

The app MUST refresh affected records after moderation.

### 20.6 Order administration

- Search and status filter.
- Detail presentation.
- Status update restricted to database-supported values and role policy.
- Audit confirmation.

Current backend accepts an arbitrary request status before the database
constraint rejects invalid values. Add explicit validation and a transition
policy before production.

### 20.7 Market prices

- List records.
- Search/filter where supported.
- Delete.
- Trigger manual server sync.
- View sync logs.
- Display running, success, failed, skipped, and counts.

The dedicated manual-sync router currently permits only the literal `admin`
role, unlike the broader admin middleware. This role policy must be resolved.

### 20.8 Remaining admin modules

Current read-only route placeholders include:

- AI models.
- Analytics.
- CMS.
- Notifications.
- Payments.
- Reports.
- Security.
- Settings.
- Weather.
- Subscriptions.
- Support.
- Super-admin.

Several return generic `admin_settings`, `orders`, `notifications`, or all-user
rows rather than domain-specific contracts. Mobile MUST treat them as phased and
must not imply full functionality.

The current super-admin placeholder selects `*` from users and could expose
password hashes. It MUST not be consumed by mobile and must be fixed immediately.

## 21. Feature completion checklist

A feature is complete only when:

- Its route and navigation behavior exist.
- Loading, empty, cached, stale, error, and success states exist.
- Online requests use typed validated contracts.
- Supported offline behavior is honest and recoverable.
- English and Urdu/RTL pass.
- Screen-reader and large-text behavior pass.
- Analytics contain no prohibited data.
- Backend authorization is verified.
- Unit, integration, and E2E tests cover the critical path.
- No known release-blocking backend gap remains for that feature.
