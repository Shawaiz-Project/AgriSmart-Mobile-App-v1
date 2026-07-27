# 13 — Backend Mobile Readiness

## 1. Purpose

This is a source-grounded readiness audit of the current AgriSmart Express and
PostgreSQL backend for the complete Expo mobile application.

Status labels:

- **Ready** — usable by mobile with normal hardening/testing.
- **Needs correction** — endpoint exists but has a correctness, privacy,
  validation, or scalability issue.
- **Backend gap** — required endpoint/data model does not exist.
- **Placeholder** — route exists but does not implement the named domain.
- **Release blocker** — production mobile release must not proceed while open.

## 2. Executive assessment

### Ready or substantially usable

- Email/password registration and login.
- OTP issue/verify/reset foundations.
- Authenticated profile read/update.
- Farm CRUD with ownership checks.
- Crop list/create/update/delete with ownership checks.
- Dashboard core counts.
- Marketplace browse/detail and seller CRUD.
- Transactional order creation with stock decrement.
- Buyer/seller order lists.
- Stored notifications and read actions.
- Backend AI chat and image scan proxy.
- Weather proxy.
- AMIS price list/latest/trends/cities/crops/dashboard.
- Core admin dashboard, farm/crop/listing/order/market-price lists and several
  moderation actions.

### Major readiness gaps

- Credential exposure in the supplied archive/source.
- No refresh-token rotation or device sessions.
- Bearer logout does not revoke tokens.
- No mobile push registration/preferences/delivery API.
- No object storage or authenticated media upload.
- No persisted disease scan/report model.
- No idempotency or conflict/version contract for offline mutations.
- Order transition and cancellation inventory behavior is incomplete.
- Several admin routes are placeholders or unsafe.
- Incomplete OpenAPI and backend automated tests.

## 3. P0 release blockers

### 3.1 Exposed secrets

Observed:

- `backend/.env` is present in the project archive.
- The web `AIAssistant.tsx` contains a direct Gemini API key.

Required actions:

1. Revoke and rotate all real values that have been distributed or committed.
2. Remove `.env` from source archives and repository history where practical.
3. Keep only `.env.example` with variable names/placeholders.
4. Remove direct browser/mobile provider calls.
5. Add automated secret scanning.
6. Review build artifacts and logs for historical exposure.

Status: **Release blocker**.

### 3.2 Session lifecycle

Current:

- One JWT is signed with an environment-configured expiry.
- Token is returned to client and optionally placed in a web cookie.
- `/auth/logout` only clears the cookie.
- No refresh token, device session, token family, or server revocation exists.

Required:

- Short-lived access token.
- Rotating refresh token stored hashed server-side.
- Device session table.
- Refresh reuse detection.
- Logout current device and all devices.
- Session list/revoke.
- Password-reset session policy.
- Admin idle/absolute timeout and MFA.

Status: **Backend gap / Release blocker**.

### 3.3 Super-admin data exposure

Current `GET /api/v1/admin/super-admin` uses `SELECT * FROM users`.
The users table includes `password_hash` and other fields that must never be
returned to mobile.

Required:

- Remove/disable the placeholder route immediately.
- Add explicit selected columns.
- Add super-admin-only permission.
- Implement purpose-specific role-management endpoints.
- Add response-schema tests proving secret columns cannot appear.

Status: **Release blocker**.

### 3.4 Direct AI key usage

Current web code calls Gemini directly with an embedded key. Mobile must use the
backend endpoint only.

Required:

- Revoke key.
- Delete direct provider implementation.
- Add backend provider key management, quotas, structured errors, and privacy
  controls.

Status: **Release blocker for secure mobile AI**.

## 4. Authentication and OTP readiness

### Current strengths

- Password hashes use bcrypt.
- Registration normalizes email.
- OTP codes are randomly generated, SHA-256 hashed, purpose-tagged, expiring,
  attempt-limited, and prior active codes are consumed.
- Forgot-password response avoids account enumeration.
- Auth middleware supports bearer tokens.

### Issues

#### Login OTP can create an account

`verifyOtp` creates a new farmer user when the email has no existing user,
regardless of an explicit registration/terms flow.

Risk:

- Login and signup semantics are mixed.
- Terms/privacy acceptance is not recorded.
- Role defaults silently to farmer.

Fix:

- OTP request includes explicit purpose.
- Login OTP requires existing account.
- Registration OTP requires a pending registration record.
- Reset OTP cannot authenticate.

Status: **Needs correction / P0**.

#### Password policy

Current minimum is six characters.

Fix:

- Adopt stronger minimum length and breached/common-password controls according
  to product security policy.
- Keep password-manager compatibility.

Status: **Needs correction**.

#### Logout route authentication

`POST /auth/logout` does not require auth and cannot revoke a bearer token.

Fix: device-session revocation architecture.

#### Email verification/login policy

Email/password login does not block an unverified user. Decide and enforce the
intended policy consistently.

#### OTP resend/rate limits

Global route rate limits exist, but production should add account/device-aware
controls and response retry metadata.

## 5. User/profile readiness

Current endpoint:

- `GET /auth/me`
- `PATCH /users/me`

Supported profile data is suitable for mobile.

Gaps:

- Avatar upload absent; only URL accepted.
- No account deletion request.
- No data export.
- No notification preferences.
- No active sessions UI/API.
- No phone verification.
- No legal acceptance/version records.

Recommended additions:

```text
POST /api/v1/account/deletion-requests
GET  /api/v1/account/export
GET  /api/v1/auth/sessions
DELETE /api/v1/auth/sessions/:id
GET/PATCH /api/v1/notification-preferences
```

## 6. Farm readiness

### Current

- Owner list with pagination.
- Owner detail.
- Create/update validation.
- Delete with owner check.
- Database cascade removes crops.

### Corrections

- Validate latitude/longitude ranges in `FarmSchema`; current schema accepts any
  number.
- Add entity version/ETag for offline conflict detection.
- Consider PATCH semantics or document PUT as full replacement.
- Add optional crop count for list efficiency.
- Add consistent `meta` pagination envelope.
- Add idempotency support for create/update.

Status: **Usable online; backend work required for full offline support**.

## 7. Crop readiness

### Current

- Owner-scoped list.
- Filter by `farmId`.
- Create validates declared schema and verifies farm ownership.
- Update/delete verify ownership through farm.

### Issues

- `PUT /crops/:id` route does not call the declared Zod validator.
- No single crop detail endpoint.
- Update ignores a submitted `farm_id`; crop cannot be moved and behavior is not
  documented.
- No date relationship validation.
- No pagination/search/health server filters.
- No version/ETag/idempotency.

Required:

```text
GET   /api/v1/crops/:id
PATCH /api/v1/crops/:id
```

with validation and ownership.

Status: **Needs correction**.

## 8. Dashboard readiness

Current user dashboard provides reliable:

- Farm count.
- Crop count.
- Active listing count.
- Recent orders.
- Unread notification count.

Mobile composes weather, crop health, farms, and prices through separate calls.

Recommended:

- Keep lightweight dashboard or add a mobile aggregate endpoint with independent
  partial-source status.
- Include timestamps.
- Avoid making provider failure fail all dashboard data.

Status: **Ready for initial mobile composition**.

## 9. Marketplace readiness

### Current strengths

- Public list and detail.
- Search and price/category filters.
- Seller-owned list/create/update/delete.
- Up to eight URL images in validation.
- Ownership checks for edits/deletes.

### Issues

#### Public seller email

Listing detail returns `seller_email` publicly.

Fix:

- Remove it from public response.
- Use a privacy-safe contact/order workflow.

Status: **Privacy correction / P0**.

#### No image upload

The listing API accepts only URL strings.

Required:

- Authenticated upload authorization/multipart flow.
- Media table/object storage.
- Type/size/dimension checks.
- Orphan cleanup.
- Delete lifecycle.
- Signed access for nonpublic media when needed.

Status: **Backend gap / blocks complete mobile listing creation**.

#### Pagination metadata

List returns page/limit but no total/has-next cursor. Add standard metadata.

#### Query validation

Marketplace query values are not Zod-validated. Add category, numeric range,
page, and limit validation.

#### Concurrency/versioning

Add version/ETag for price/quantity edits.

## 10. Order readiness

### Current strengths

- Listing row is locked with `FOR UPDATE` during creation.
- Own-listing purchase is rejected.
- Stock availability is checked.
- Order insert, stock decrement, and stored notification occur in a transaction.
- Buyer/seller lists are scoped by authenticated user.

### Critical issues

#### No idempotency

If the server commits but the mobile loses the response, retry can create another
order and decrement stock again.

Required:

- Idempotency key storage and replay.
- Request hash binding.
- Client mutation ID.

Status: **Release blocker for robust mobile ordering**.

#### Incomplete status transition graph

Current seller may set confirmed, shipped, or delivered from almost any state.
Only cancellation is limited to pending.

Required transition graph:

```text
pending -> confirmed -> shipped -> delivered
pending -> cancelled
```

Decide if seller cancellation is allowed and under what conditions. Reject
terminal-state updates.

#### Cancellation does not restore stock

Order creation decrements quantity. Cancelling a pending order does not return
stock.

Fix transactionally and prevent double restoration.

Status: **Release blocker for correct marketplace stock**.

#### Notifications

Every status update notifies buyer, including potentially repeated/invalid
transitions. Add idempotent event/outbox delivery.

#### Missing detail and pagination

Add `GET /orders/:id` with relationship authorization and paginate lists.

#### Monetary precision

`Number(price_per_unit) * quantity` uses JavaScript floating-point before storing
numeric. Use decimal-safe server calculation/SQL and define rounding.

## 11. Notification readiness

### Current

- Stored inbox.
- Unread count.
- Mark read/all read.
- SSE push to connected clients.

### Issues

- No remote push token/device endpoints.
- No preferences.
- No notification target metadata/record ID in schema.
- SSE JWT is passed in query string.
- List is fixed to 100 without pagination.
- Push function appears ephemeral and is not a durable delivery queue.

Required:

- Device/push-token tables.
- Preference categories.
- Notification `data` JSON with safe target identifiers.
- Delivery job/outbox and provider receipts.
- Invalid token cleanup.
- Pagination.
- Secure foreground stream ticket if retained.

Status: **Backend gap / P0 because push is required scope**.

## 12. AI chat readiness

### Current

- Backend-only Gemini/OpenAI selection is available.
- Authentication required.
- Message length limited.
- History role shape validated.
- Provider errors are converted to API errors.

### Required hardening

- Remove all direct web key use.
- Add provider timeouts and abort.
- Add stable error codes (`AI_UNAVAILABLE`, `AI_RATE_LIMIT`, etc.).
- Add user/provider quota and abuse controls.
- Add content/privacy/retention policy.
- Bound history count and total characters/tokens.
- Validate output where structured output is expected.
- Add observability without storing prompt bodies by default.
- Decide whether chat history remains local or server-side.

Status: **Usable after security hardening**.

## 13. Disease scanner readiness

### Current

- Authenticated multipart endpoint.
- In-memory upload.
- 8 MB size limit.
- Provider asks for JSON.
- Parser attempts to extract JSON and otherwise returns `{ raw }`.

### Gaps

- No MIME allowlist/sniffing in route.
- No dimension/decompression protection.
- No user/crop link.
- No persisted scan/report table.
- No media/object storage.
- No history/detail/delete.
- No report status/async job.
- No server schema validation of provider result.
- No model/version/provider metadata.
- No disclaimer/safety content fields.
- No retention/deletion policy.

Recommended tables:

```sql
crop_scans(
  id, user_id, crop_id, media_id, status, provider, model,
  result_json, error_code, created_at, completed_at
)
```

Recommended endpoints:

```text
POST   /api/v1/scans
GET    /api/v1/scans
GET    /api/v1/scans/:id
DELETE /api/v1/scans/:id
POST   /api/v1/scans/:id/retry
```

Status: **Backend gap / blocks required scan history and deep links**.

## 14. Weather readiness

### Current

- City geocoding.
- Coordinate query.
- Current and five-day forecast.
- Query validation.
- Backend-only provider key.

### Correctness issue

When `units=imperial`:

- Fields still use Celsius/kph names.
- Wind is multiplied by 3.6 even though provider speed units differ.

Recommended:

- Always fetch/store metric and expose explicit metric contract, or
- Return generic names with a units object and correct conversion.
- Add provider timeout.
- Add cache/stale metadata.
- Add rate limiting/circuit breaker.

Status: **Needs correction; mobile should request metric only meanwhile**.

## 15. AMIS market-price readiness

### Current strengths

- Normalized storage.
- Latest, trends, list, city/crop dimensions, dashboard.
- Redis-optional cache.
- Sync job/logs.
- Manual sync rate limit.

### Issues

- Two admin routers share `/admin/market-prices` responsibilities.
- Manual sync/logs router uses `requireRole("admin")`, excluding `super_admin`,
  `moderator`, `support`, and `analyst` regardless of intended policy.
- Pagination helper caps at 50 while validation allows 100.
- Need explicit freshness/stale behavior when scheduled sync fails.
- Need permission such as `market_prices.sync` rather than coarse role.

Status: **Substantially ready after policy/contract cleanup**.

## 16. Admin authentication and permissions

### Current

Admin login restricts to five admin role names and writes a login audit record.
Most admin modules use `requireAdmin`, which allows all five roles equally.

### Gaps

- No granular permission enforcement.
- No MFA.
- No recent-auth challenge.
- No device session/revoke.
- No failed-login audit/security alert policy.
- Login email is not normalized in query.
- Admin `/me` uses requireAuth but does not independently reject a non-admin
  token; mobile route selection may hide it, but server should enforce admin
  role.

Status: **P0 before admin production release**.

## 17. Admin user route schema bug

Admin user list/detail selects `country`, but the provided `users` schema has no
`country` column.

Likely result: database query error for those endpoints.

Fix options:

- Remove `country` from queries, or
- Add a deliberate migration and profile/API support.

Also:

- Prevent deleting self or last super admin.
- Add permission checks.
- Consider soft-delete/deactivation instead of immediate cascade deletion.
- Add audit reason.

Status: **Release blocker for admin user module**.

## 18. Admin dashboard accuracy

Current placeholders/proxies:

- `totalExperts: 0` hardcoded.
- `totalBuyers = totalUsers - totalFarmers`, which includes admin roles.
- `activeUsers = floor(totalUsers * 0.8)` mock.
- disease reports count notifications whose title contains “disease.”

Required:

- Compute real definitions.
- Return metric metadata/definition.
- Remove or mark approximate until real.

Mobile must not present these as factual without labels.

## 19. Admin order endpoint validation

`PATCH /admin/orders/:id/status` accepts any nonempty status. The database check
constraint may reject invalid values, but that is not a sufficient API contract.

Required:

- Zod enum.
- Transition graph.
- Permission policy.
- Audit reason.
- Notifications/event handling.
- Concurrency/version check.

Status: **Needs correction / P0 for admin order updates**.

## 20. Placeholder admin modules

The following named modules currently return generic data rather than domain
functionality:

| Route | Current source |
| --- | --- |
| `/admin/ai-models` | `admin_settings` rows |
| `/admin/analytics` | `admin_settings` rows |
| `/admin/cms` | `admin_settings` rows |
| `/admin/reports` | `admin_settings` rows |
| `/admin/security` | `admin_settings` rows |
| `/admin/settings` | `admin_settings` rows |
| `/admin/weather` | `admin_settings` rows |
| `/admin/disease-reports` | notifications rows |
| `/admin/payments` | orders rows |
| `/admin/notifications` | raw notifications rows |
| `/admin/subscriptions` | raw user subscriptions |
| `/admin/support` | raw support tickets |

These may support a read-only prototype, but they do not meet complete module
requirements. Feature-capability flags must hide unavailable actions.

Status: **Placeholder / phased**.

## 21. Support readiness

Database tables exist for tickets and replies. Admin can list raw tickets.

Missing:

- User create/list/detail/reply.
- Admin ticket detail/replies.
- Assignment/status/priority updates.
- Internal notes.
- Push notification on reply.
- Authorization and audit rules.
- Pagination/filter/search.

Status: **Backend gap**.

## 22. Subscription/payment readiness

Tables exist for plans and user subscriptions. Admin list is raw. Payment route
is not a payment system; it lists orders.

Missing:

- User plan list/current entitlement.
- Purchase validation.
- App Store/Play billing receipt/server notification handling.
- Restore.
- Renewal/expiry/cancellation.
- Webhook idempotency.
- Refund/revocation.
- Entitlement checks.

Status: **Backend gap; do not claim live purchase support**.

## 23. Audit logging readiness

Current destructive admin operations write basic audit rows.

Improve:

- Record success/failure.
- Add request ID.
- Actor device session.
- Target summary and before/after safe diffs.
- Reason.
- Role/permission used.
- IP and user agent consistently.
- Filters and detail endpoint.
- Retention and access policy.
- Prevent audit deletion/edit by normal admin roles.

## 24. Validation and error consistency

Current common error envelope is useful and includes request ID. Improvements:

- Stable machine-readable error codes.
- Field error normalization.
- `Retry-After` for rate limit/provider states.
- Validation on all query/body/admin routes.
- Prevent database constraint text from becoming user-facing errors.
- Standard success/pagination envelopes.
- Explicit provider error category.

## 25. OpenAPI and contract readiness

Current OpenAPI documentation is limited and does not cover the full API.

Required:

- All routes, auth, schemas, enums, pagination, errors, and examples.
- Mobile-required new endpoints.
- Generated/validated API contract in CI.
- Backward compatibility review.
- API changelog.
- Contract tests against responses.

Status: **P1, but foundational for reliable complete mobile implementation**.

## 26. Database/mobile schema additions

Recommended additions:

- `device_sessions`
- `push_devices`
- `notification_preferences`
- `notification_deliveries`
- notification `data JSONB`
- `media_assets`
- `crop_scans`
- `idempotency_records`
- legal acceptance records
- entity `version` fields or ETag strategy
- account deletion/export request records
- subscription billing/entitlement records if purchases proceed

All migrations need indexes, retention, authorization, and rollback strategy.

## 27. Recommended implementation order

1. Rotate/remove secrets.
2. Disable unsafe super-admin route/direct AI key.
3. Implement refresh/device sessions/logout.
4. Correct OTP purpose semantics.
5. Fix admin user schema query and admin role validation.
6. Add order idempotency, transition graph, and stock restoration.
7. Add push device/preferences/delivery.
8. Add media upload/object storage.
9. Add persisted crop scans.
10. Add entity versions/conflict support.
11. Standardize validation/errors/pagination.
12. Complete support/subscription/admin domain APIs as included in release.
13. Expand OpenAPI and tests.

## 28. Backend readiness checklist

### Security P0

- [ ] All exposed credentials rotated.
- [ ] `.env` removed from distribution/source.
- [ ] Direct client AI key removed/revoked.
- [ ] Super-admin hash exposure removed.
- [ ] Refresh/device sessions implemented.
- [ ] Bearer logout/revoke works.
- [ ] Admin MFA/granular permission plan complete.

### Correctness P0

- [ ] OTP login cannot create unintended account.
- [ ] Order idempotency works.
- [ ] Order transition graph enforced.
- [ ] Cancellation restores stock once.
- [ ] Admin user query schema fixed.
- [ ] Admin order status validated.

### Required mobile capabilities

- [ ] Push registration/preferences/delivery.
- [ ] Media upload/object storage.
- [ ] Persisted scan history/detail.
- [ ] Mobile config/minimum version.
- [ ] Legal versions/acceptance.
- [ ] Version/conflict support for offline mutations.

### Contract/quality

- [ ] Full OpenAPI.
- [ ] Standard errors/pagination.
- [ ] Ownership/role tests.
- [ ] Provider timeout/error tests.
- [ ] Secret and response-field tests.
- [ ] Backward compatibility policy.

## 29. Readiness conclusion

The backend is a solid prototype foundation and can support early online mobile
vertical slices. It is not yet production-complete for the documented full
mobile scope. The highest-risk gaps are credential/session security, order
idempotency and stock correctness, push, media/scan persistence, offline
conflict support, and unsafe/incomplete admin routes.
