# 14 — Acceptance Criteria

## 1. Purpose

These criteria define testable completion for the complete AgriSmart Android and
iOS application. A feature is not accepted because a screen exists; it must work
with the backend, permissions, offline states, localization, accessibility,
security, and failure recovery described here.

Evidence may include automated test results, E2E runs, screenshots/video,
request/response traces with secrets redacted, accessibility reports, and signed
release checklists.

## 2. Global release criteria

The application is accepted only when:

- Production Android and iOS binaries install and launch.
- No WebView is used as the primary authenticated experience.
- All required role routes are native and protected.
- Backend authorization is enforced.
- English and Urdu/RTL pass.
- Critical screens pass screen-reader and large-text tests.
- Core cached reads work offline after first sync.
- Offline drafts and approved queued operations are honest and recoverable.
- Push, deep links, camera/gallery, location, and sharing work on real devices.
- No provider/database/JWT/SMTP secret is present in the mobile bundle.
- No blocker/critical defect remains.
- Backend P0 readiness items are complete.

## 3. App bootstrap

### AC-BS-01 — First launch

**Given** a fresh installation with no session  
**When** the app starts  
**Then** splash remains until fonts, language, theme, database migration, and
initial routing are ready, and the Welcome screen appears without a permission
prompt.

### AC-BS-02 — Authenticated online launch

**Given** a valid stored session and network access  
**When** the app starts  
**Then** it validates the session, obtains the server role, and opens the correct
app/admin shell.

### AC-BS-03 — Authenticated offline launch

**Given** a previously verified session within offline policy and cached data  
**When** the app starts without network  
**Then** it opens cached read-only mode with an offline banner and does not claim
server authorization was revalidated.

### AC-BS-04 — Migration failure

**Given** a database migration cannot complete  
**When** bootstrap runs  
**Then** the app shows a recoverable diagnostic state and does not continue with
an unknown schema.

### AC-BS-05 — Mandatory update

**Given** backend mobile config marks the installed binary unsupported  
**When** bootstrap completes online  
**Then** a localized update screen explains the requirement and links to the
correct store without exposing protected content.

## 4. Authentication

### AC-AU-01 — Registration

A farmer or buyer can submit valid name, email, password, role, and legal
acceptance; the account is created and the app opens OTP verification.

### AC-AU-02 — Duplicate email

A `409` response is shown as an email-already-registered error while preserving
non-sensitive form values.

### AC-AU-03 — OTP entry

Six-digit input supports paste, numeric keyboard, OS autofill where available,
expiration, resend cooldown, and accessible error announcement.

### AC-AU-04 — OTP purpose

Login OTP cannot create a new account, registration OTP cannot reset a password,
and reset OTP cannot authenticate a session.

### AC-AU-05 — Password login

Valid credentials create a validated session in SecureStore; invalid credentials
do not reveal whether the email exists beyond the approved response.

### AC-AU-06 — Refresh rotation

When access token expires, one refresh request rotates the refresh token; reuse
of an old token revokes/flags the token family according to policy.

### AC-AU-07 — Logout

Logout revokes the device session, clears SecureStore and protected query state,
stops push/streams, and Back cannot reveal a protected screen.

### AC-AU-08 — Role routing

Server-confirmed farmer/buyer sessions cannot enter admin routes, and admin
sessions cannot be authorized solely from cached local role state.

## 5. Farms

### AC-FA-01 — Farm list

The user sees only owned farms, can refresh/search, and sees empty/loading/cached
/error states.

### AC-FA-02 — Create farm

Valid fields create one server farm; the returned record appears without a full
app restart.

### AC-FA-03 — Validation

Invalid name, area, coordinates, or excessive field length is blocked locally
and rejected consistently by backend validation.

### AC-FA-04 — Offline draft

Without network, the user can save a farm draft. The UI says “Saved as draft on
this device,” not “Farm created.”

### AC-FA-05 — Offline queued create

After idempotency support is enabled, one queued create produces at most one
server record even if the response is lost and retried.

### AC-FA-06 — Detail ownership

A user cannot retrieve, update, or delete another user's farm by changing the ID.

### AC-FA-07 — Delete consequence

Farm deletion requires confirmation that associated crops will be removed and
refreshes all affected caches after success.

## 6. Crops

### AC-CR-01 — List/filter

Crops can be filtered by farm and health and searched by name/variety without
showing another user's crop.

### AC-CR-02 — Create/edit

Valid crop data is persisted and dates/status/notes render correctly after
reload.

### AC-CR-03 — Date rule

Expected harvest before sowing is rejected by both app and backend.

### AC-CR-04 — Missing/deleted farm

Creating or syncing a crop for a deleted/unowned farm results in a clear blocked
state without losing the draft.

### AC-CR-05 — Detail

A dedicated or cached detail view resolves the correct crop and handles deleted
records safely.

## 7. Dashboard

### AC-DA-01 — Partial resilience

If weather or AMIS fails, farm/crop/order counts still render and the failed card
shows its own recovery state.

### AC-DA-02 — Refresh

Pull-to-refresh refreshes all visible modules and displays independent progress
without duplicate requests.

### AC-DA-03 — Accuracy

No mocked/proxy admin metric is presented as factual without an explicit label.

### AC-DA-04 — Staleness

Cached cards display the last synchronized time when outside freshness policy.

## 8. Disease scanner

### AC-SC-01 — Permission

Camera permission is requested only after the user chooses Camera and permanent
denial provides settings/gallery fallback.

### AC-SC-02 — Gallery

A supported gallery image can be selected, previewed, removed/retaken, prepared,
and uploaded.

### AC-SC-03 — File limit

Unsupported or oversized images are rejected before or by the server with a
clear recovery action.

### AC-SC-04 — Result

Structured crop, disease, severity, confidence, symptoms, treatment, and
prevention render with an advisory disclaimer.

### AC-SC-05 — Malformed provider output

Malformed AI output produces a safe “unable to structure result” state and does
not crash.

### AC-SC-06 — Persistence

A completed report has a server ID, appears in history, opens by deep link, and
is inaccessible to other users.

### AC-SC-07 — Offline

An offline-selected scan may be saved as a local draft; it is not described as
an analyzed report before server completion.

## 9. Weather

### AC-WE-01 — City search

A valid city returns location, current, hourly, and daily data; an unknown city
shows not found.

### AC-WE-02 — Current location

Permission and services states are handled; manual city fallback remains usable.

### AC-WE-03 — Units

Metric and imperial presentation is mathematically correct and labels match the
actual values.

### AC-WE-04 — Offline cache

Cached weather renders offline with age/stale warning and never appears as newly
refreshed.

### AC-WE-05 — Provider outage

Provider/API failure retains cached data and provides retry/request details.

## 10. AMIS prices and analytics

### AC-MP-01 — Latest prices

City/crop filters display correct market, min/max/average, unit, source, and date.

### AC-MP-02 — Trends

A 2–365-day trend renders chart and equivalent accessible table/summary.

### AC-MP-03 — Missing dates

Missing market dates are shown as missing; no invented values are displayed.

### AC-MP-04 — Admin sync

An authorized role can trigger one manual sync, observe running/final result,
and inspect log counts/error. Unauthorized roles receive 403 and no action.

## 11. Marketplace

### AC-MK-01 — Browse

Search/category/price filters and pagination return stable lists with loading,
empty, refresh, and error states.

### AC-MK-02 — Privacy

Public listing detail does not expose seller password, token, email, phone, or
private profile data unless an approved contact policy explicitly permits it.

### AC-MK-03 — Own listing

A signed-in user cannot order their own listing in the UI or API.

### AC-MK-04 — Listing media

A seller can select/reorder up to eight images, upload them through authenticated
server authorization, and create the listing using server media IDs.

### AC-MK-05 — Offline listing draft

Listing text and durable local image references survive restart without claiming
server publication.

### AC-MK-06 — Version conflict

If quantity/price changed on the server after editing began, the app receives a
conflict and asks for review rather than silently overwriting.

## 12. Orders

### AC-OR-01 — Create

A buyer selects a positive available quantity, enters a valid address, confirms
the preview, and receives one server order with authoritative total.

### AC-OR-02 — Idempotency

Repeated identical create with the same idempotency key returns the same order
and decrements stock once.

### AC-OR-03 — Insufficient stock

Concurrent purchase that exhausts stock causes a clear server rejection and a
listing refresh.

### AC-OR-04 — Actor separation

Buyer and seller lists contain only orders related to the current user.

### AC-OR-05 — Transition graph

Only `pending -> confirmed -> shipped -> delivered` and approved cancellation
transitions succeed; jumps/reversal/terminal edits fail.

### AC-OR-06 — Cancellation stock

Cancelling an eligible order restores reserved/decremented stock exactly once.

### AC-OR-07 — Offline

Order creation/status mutation is unavailable offline and explains why; no local
success is fabricated.

## 13. Notifications and push

### AC-NO-01 — Inbox

The current user's notifications load, display read state, and can be marked read
individually or all at once.

### AC-NO-02 — Permission timing

The OS notification prompt appears only after contextual education and user
choice.

### AC-NO-03 — Device registration

A real-device token is registered to the authenticated device session and
updated/unregistered correctly.

### AC-NO-04 — Delivery

Order/status events create stored notifications and remote push without
unintended duplicates.

### AC-NO-05 — Deep-link state

Notification opens the correct authorized record from killed, backgrounded, and
foreground states.

### AC-NO-06 — Safe payload

Payload contains no token, shipping address, support body, AI content, or exact
location.

## 14. AI advisor

### AC-AI-01 — Backend only

Mobile bundle contains no AI provider key and all messages go through the
AgriSmart API.

### AC-AI-02 — Conversation

User can send, cancel, retry a failed message, and clear local history.

### AC-AI-03 — Privacy

The UI explains provider processing and no hidden files/location/profile fields
are appended to prompts.

### AC-AI-04 — Failure

Rate limit, timeout, provider unavailable, and malformed response have distinct
recoverable states.

## 15. Profile/settings/subscription/help

### AC-PS-01 — Profile

Supported fields update and persist; email/role cannot be changed through the
profile form.

### AC-PS-02 — Theme/language/units

Settings survive restart, Urdu changes direction, and numerical formatting is
correct.

### AC-PS-03 — Notification settings

OS permission, push registration, and server category preference are displayed
as separate states.

### AC-PS-04 — Cache management

User can see cache/pending work and clear downloaded cache without silently
deleting SecureStore tokens or pending mutations.

### AC-PS-05 — Subscription truth

No purchase/restore/manage action claims success until billing receipt and
backend entitlement are confirmed.

### AC-PS-06 — Support

If ticket APIs are included, user can create/list/open/reply only to authorized
tickets. Otherwise the app shows working contact/FAQ actions and hides ticket UI.

## 16. Admin

### AC-AD-01 — Admin authentication

Only server-confirmed admin roles with required MFA/permission enter admin shell.

### AC-AD-02 — Permission matrix

Each module/action is allowed or denied by backend permission; hiding UI is not
the only control.

### AC-AD-03 — User list

Admin user list/detail executes against the actual schema and never returns
`password_hash`, OTP, token, or secret columns.

### AC-AD-04 — Destructive actions

Delete/moderation/status changes require confirmation, permission, server
success, and audit record with request ID/reason where required.

### AC-AD-05 — Dashboard accuracy

Mock/proxy metrics are either corrected or visibly labeled approximate.

### AC-AD-06 — Placeholder modules

A placeholder backend route cannot be presented as complete domain
functionality. It is hidden, read-only and labeled, or replaced by a real API.

### AC-AD-07 — Market sync role

Intended permission policy is consistent across normal admin and dedicated sync
routers.

### AC-AD-08 — Super-admin safety

No endpoint consumed by mobile selects/returns unrestricted user rows.

## 17. Offline and sync

### AC-OF-01 — Cached read

Previously synchronized farms, crops, weather, prices, listings, orders, and
notifications remain readable offline within retention policy.

### AC-OF-02 — Honest status

Every cached/draft/queued/conflict state is explicitly labeled.

### AC-OF-03 — Restart durability

Draft and queued records survive app/device restart.

### AC-OF-04 — Dependency

Offline-created crop waits for its offline-created farm and uses server ID after
farm success.

### AC-OF-05 — Ambiguous response

Network loss after server commit does not create a duplicate on retry.

### AC-OF-06 — Conflict

Conflicting local/server edits block and show a resolution flow; important data
is not silently overwritten.

### AC-OF-07 — Account isolation

Signing into a different account cannot reveal the previous account's cache,
drafts, outbox, AI chat, or protected files.

### AC-OF-08 — Logout pending work

Logout warns about unsynced work and follows documented deletion/retention
policy; work is never sent under another account.

## 18. Accessibility and i18n

### AC-AX-01 — Screen readers

All critical tasks can be completed with VoiceOver and TalkBack.

### AC-AX-02 — Large text

At 200% text size, essential content/actions remain visible or scrollable and do
not overlap.

### AC-AX-03 — Touch targets

Primary controls meet documented minimum target sizes and have visible pressed/
focus state.

### AC-AX-04 — Color independence

Health/order/sync/error status includes text/icon, not color alone.

### AC-AX-05 — RTL

Urdu mirrors layout/directional controls correctly while preserving LTR emails,
OTP, URLs, numbers, and technical tokens.

### AC-AX-06 — Charts

Every chart has a navigable text/table alternative.

### AC-AX-07 — Reduced motion

Nonessential motion is reduced/removed when OS reduced-motion is enabled.

## 19. Security and privacy

### AC-SE-01 — Secret scan

Source and production artifacts contain no backend/provider credentials.

### AC-SE-02 — Token storage

Tokens exist only in secure device storage and are absent from SQLite, logs,
analytics, crash reports, and URLs.

### AC-SE-03 — HTTPS

Production rejects cleartext API traffic.

### AC-SE-04 — BOLA/IDOR

Cross-user identifier tests fail with 403/404 and no data leakage for all domain
records.

### AC-SE-05 — Admin sensitive fields

No admin response includes password hashes, refresh hashes, OTP data, or secrets.

### AC-SE-06 — Upload safety

Server rejects disallowed MIME, oversized/corrupt content and authorizes
read/delete by ownership.

### AC-SE-07 — Analytics redaction

Prohibited sensitive values never appear in telemetry.

### AC-SE-08 — Privacy controls

Privacy/terms versions are visible; user can clear local history/cache and access
account deletion request process.

## 20. Performance and reliability

### AC-PR-01 — Startup

First usable route appears without waiting for noncritical provider sync and no
startup crash occurs on documented device matrix.

### AC-PR-02 — Lists

Long marketplace/admin lists paginate and scroll without severe frame drops or
unbounded memory growth.

### AC-PR-03 — Camera memory

Repeated scan/listing image flows do not retain large base64 objects or cause
progressive memory growth.

### AC-PR-04 — Provider isolation

Weather/AI/AMIS provider outage does not crash or prevent unrelated core use.

### AC-PR-05 — Crash/ANR/hang

Release meets organization-defined crash-free, Android ANR, and iOS hang gates.

## 21. Build and release

### AC-RL-01 — Environment separation

Development, preview, and production use distinct package/bundle IDs or safely
managed variants, API URLs, push projects, and update channels.

### AC-RL-02 — Reproducible build

A clean checkout with documented environment can produce the same versioned
Android/iOS release configuration.

### AC-RL-03 — Native/OTA compatibility

An update requiring native changes cannot be delivered to an incompatible
runtime through OTA.

### AC-RL-04 — Store readiness

Store metadata, screenshots, privacy/data-safety declarations, support/privacy
URLs, signing, and review instructions are complete.

### AC-RL-05 — Rollback

Team can pause staged rollout, roll back/re-publish OTA, and deploy a compatible
backend recovery according to runbooks.

## 22. Final release sign-off

Required approvals/evidence:

- Product scope acceptance.
- Mobile engineering acceptance.
- Backend readiness acceptance.
- QA test report.
- Accessibility/Urdu review.
- Security/privacy review.
- Operations/support readiness.
- Android and iOS store build verification.
- Known-risk acceptance with no blocker/critical defects.
