# 08 — Authentication, Security, and Privacy

## 1. Security objective

Protect user accounts, agricultural data, marketplace transactions, uploaded
images, admin functions, and provider credentials across Android and iOS.
Security decisions must assume that the mobile binary, JavaScript bundle, local
filesystem, network requests, and public configuration can be inspected by an
attacker.

The backend remains the authorization boundary. Mobile route guards and hidden
buttons are usability controls, not security controls.

## 2. Immediate source-code findings

The reviewed project archive contains security issues that must be resolved
before mobile production work uses the same credentials:

1. `backend/.env` is included in the project archive. Any real database, JWT,
   SMTP, weather, AI, Redis, or seed-admin credentials in that file must be
   treated as exposed, rotated, and removed from source/distribution archives.
2. `frontend/src/pages/app/AIAssistant.tsx` contains a hardcoded Gemini API key
   and direct provider request. Revoke the key, remove it from history where
   practical, and route all AI traffic through the backend.
3. Current bearer JWTs have no refresh-token rotation or server-side device
   revocation.
4. Current SSE authentication places a JWT in the URL query string.
5. The super-admin placeholder selects all user columns and can expose password
   hashes.

No mobile release should proceed with unresolved credential exposure.

## 3. Threat model

Protect against:

- Lost or stolen devices.
- Malicious applications reading shared data or clipboard.
- Reverse engineering and static bundle inspection.
- Network interception on untrusted Wi-Fi.
- Token theft and replay.
- Session fixation or uncontrolled long-lived JWTs.
- Brute-force login/OTP attacks.
- Unauthorized admin access.
- IDOR/BOLA access to another user's farm, crop, listing, order, or ticket.
- Duplicate stock/order mutations caused by retry.
- Malicious or oversized image uploads.
- Sensitive data in logs, analytics, crash reports, deep links, or screenshots.
- Cross-account cache leakage on shared devices.
- Dependency and supply-chain compromise.

Out of scope for mobile-only controls:

- A fully compromised/rooted device cannot be made trustworthy.
- Client-side checks cannot protect backend endpoints that lack authorization.
- Obfuscation does not make embedded secrets safe.

## 4. Production session architecture

Recommended token model:

- Short-lived access token: approximately 5–15 minutes.
- Rotating refresh token: longer-lived, one-time rotation on use.
- Server-side device session record.
- Opaque device session ID.
- Refresh-token family reuse detection.
- Per-device revoke and revoke-all capability.
- Role/permission revalidation.

Suggested backend tables:

```sql
CREATE TABLE device_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL,
  token_family_id UUID NOT NULL,
  device_name TEXT,
  platform TEXT,
  app_version TEXT,
  push_token_id UUID,
  last_ip INET,
  last_seen_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Recommended endpoints:

```text
POST   /api/v1/auth/login
POST   /api/v1/auth/otp/verify
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
POST   /api/v1/auth/logout-all
GET    /api/v1/auth/sessions
DELETE /api/v1/auth/sessions/:sessionId
```

## 5. SecureStore policy

Use Expo SecureStore for:

- Access token.
- Refresh token.
- Device-session ID.
- Optional biometric-wrapped local unlock secret.

Do not store tokens in:

- AsyncStorage.
- Expo SQLite.
- Zustand/Redux persistence.
- Plain files.
- Logs.
- Crash metadata.
- Clipboard.
- URLs.

SecureStore keys must be namespaced by environment to prevent staging and
production session confusion.

Example logical keys:

```text
agrismart.production.access_token
agrismart.production.refresh_token
agrismart.production.device_session_id
```

Handle SecureStore failure explicitly. Do not fall back silently to insecure
storage.

## 6. Session bootstrap and refresh

Bootstrap:

1. Load SecureStore values.
2. If no usable credential, show public shell.
3. If access token is near expiry and online, refresh.
4. Call `/auth/me` or `/admin/auth/me`.
5. Use server role to route.
6. On refresh reuse/revocation, clear session and explain sign-in is required.

Concurrent refresh:

- Only one refresh request may run at a time.
- Other failed requests wait for the same refresh result.
- Never recursively refresh the refresh endpoint.
- If refresh fails permanently, reject queued requests and sign out safely.

Offline session:

- Cached session enables only previously synchronized read access within a
  defined local policy.
- Sensitive mutations, admin actions, and account changes remain blocked.
- The UI clearly states that authorization could not be revalidated.

## 7. Password and OTP security

Backend requirements:

- Strengthen minimum password policy beyond the current six characters.
- Permit password-manager generated passphrases.
- Rate-limit by IP, account, and device signals without creating account
  enumeration.
- Store password hashes using an approved adaptive algorithm and calibrated
  cost. The current bcrypt implementation should be reviewed and benchmarked.
- Separate OTP purposes: registration, login, and reset.
- Do not let login OTP verification create a new account implicitly.
- Bind OTP to purpose and intended flow.
- Invalidate prior codes on resend, as the current code does.
- Expire quickly and cap attempts.
- Revoke active sessions after password reset or provide a clear policy.

Mobile requirements:

- Never log or persist OTP values.
- Mark password fields secure.
- Support password managers.
- Avoid copying passwords/OTP to clipboard.
- Clear sensitive form state after completion.
- Prevent duplicate submissions.

## 8. Admin security

Admin sessions require stronger controls:

- Backend role and permission checks on every endpoint.
- Distinct permissions for admin, super_admin, moderator, support, and analyst.
- Multi-factor authentication before production admin mobile access.
- Shorter idle and absolute session limits.
- Reauthentication for destructive or high-risk actions.
- Complete audit logs with actor, action, target, result, reason, IP, device
  session, and request ID.
- No broad `SELECT *` responses.
- No password hash, token, reset code, or secret fields in API responses.
- Server-driven permission matrix, not only role names.

Recommended permission examples:

```text
users.read
users.delete
farms.read
farms.delete
listings.moderate
orders.read
orders.update_status
market_prices.sync
support.read
support.reply
settings.read
settings.write
roles.manage
```

## 9. Authorization and object access

Every domain endpoint must verify both authentication and ownership/permission.

Examples:

- Farm detail verifies `owner_id`.
- Crop actions verify ownership through farm.
- Listing edit/delete verifies `seller_id`.
- Order read/status verifies buyer/seller/admin relationship.
- Notification read verifies `user_id`.
- Support ticket detail verifies owner or support permission.
- Scan report verifies owner/crop relationship.

UUID identifiers do not provide authorization. Add automated BOLA/IDOR tests for
all routes.

## 10. Network security

- HTTPS is mandatory outside local development.
- Reject cleartext production traffic in native configuration.
- Validate API host per environment.
- Use standard platform TLS validation.
- Certificate pinning is optional and should be adopted only with a safe
  rotation/recovery strategy; incorrect pinning can cause severe outages.
- Do not send access tokens to third-party hosts.
- Use request timeouts and body-size limits.
- Avoid secrets in query strings.
- Redact authorization headers in observability tools.

## 11. Mobile configuration and secrets

Safe public mobile configuration:

- API base URL.
- Environment name.
- Public app identifiers.
- Client-intended observability DSN.
- Feature-flag endpoint.

Never embed:

- Database URLs.
- JWT signing keys.
- AI provider keys.
- OpenWeather key.
- SMTP credentials.
- Redis credentials.
- Admin service tokens.
- Private signing material.

EAS secret variables protect build jobs, but any value compiled into client code
must still be considered public.

## 12. Local data privacy

Classify data:

### High sensitivity

- Tokens and session secrets.
- Password/OTP/reset values.
- Shipping addresses.
- Support ticket bodies.
- Admin audit/security details.
- Exact location when unnecessary.
- Uploaded crop images if linked to a person/location.

### Moderate sensitivity

- Phone, village, district.
- Farms and crop data.
- Order history.
- AI conversations.
- Notification bodies.

### Low/public sensitivity

- Public listing content.
- Public market prices.
- Bundled legal/help content.

Rules:

- Cache only what supports a product requirement.
- Retain for the shortest practical period.
- Scope rows by user.
- Clear protected data on logout under the documented policy.
- Do not back up tokens.
- Review OS backup behavior for SQLite and files.
- Provide user-initiated cache and draft deletion.

## 13. Permissions

Ask only in context:

| Permission | Trigger | Fallback |
| --- | --- | --- |
| Camera | User chooses camera scan/photo | Gallery or explanation |
| Photo library | User chooses gallery/listing images | Camera or no image |
| Foreground location | User selects current-location weather/farm pin | City search/manual address |
| Notifications | After explaining value, not at first launch | In-app inbox |
| Microphone | User enables voice input | Text input |
| Biometrics | User enables app unlock | Device credential/normal app access |

Permission denial must not block unrelated features.

## 14. Images and uploads

Backend controls required:

- MIME sniffing, not extension-only checks.
- Allowed image types.
- Byte-size and dimension limits.
- Re-encoding/metadata stripping where appropriate.
- Object-storage key generated by server.
- Malware/content scanning based on risk.
- Signed URLs with short expiry for private files.
- Authorization on download.
- Orphan cleanup.
- Retention/deletion policy.

Mobile:

- Strip unnecessary EXIF/location metadata before upload where possible.
- Warn before sharing reports externally.
- Do not write images to public shared storage unless the user explicitly saves
  or shares them.

## 15. Logging, analytics, and crash reporting

Never collect:

- Access or refresh tokens.
- Authorization headers.
- Passwords or OTPs.
- Full request/response bodies by default.
- AI message bodies.
- Support ticket bodies.
- Shipping addresses.
- Exact coordinates unless an explicit approved event needs them.
- Uploaded image bytes/URLs containing secrets.

Allowed diagnostic fields:

- Request ID.
- Endpoint template, not full sensitive URL.
- HTTP status.
- Error kind.
- App version/build/environment.
- Platform/OS/device class.
- Sync operation type and state without payload.

Use pseudonymous analytics identifiers. Provide opt-out/consent behavior required
by applicable policy and store declarations.

## 16. Deep-link privacy

Deep links may include only opaque record IDs and non-sensitive routing hints.

Avoid:

- Tokens.
- Email addresses.
- Shipping addresses.
- Message text.
- Exact coordinates.
- AI prompts/results.

Every incoming link must:

- Validate scheme/host/path.
- Revalidate authentication and role.
- Validate identifiers server-side.
- Fall back safely.
- Avoid exposing protected data on the lock screen before app unlock.

## 17. Clipboard, screenshots, and screen privacy

- Do not copy tokens, OTPs, or passwords.
- Copying request IDs and public listing links is allowed.
- Consider preventing screenshots only for narrowly justified sensitive admin or
  authentication screens; this can reduce usability and is not a universal
  protection.
- Redact protected content in app-switcher snapshots where platform support and
  risk justify it.
- Notification previews should follow user settings and avoid sensitive bodies.

## 18. Biometric app unlock

Biometrics MAY protect reopening an already authenticated local session.

It MUST NOT:

- Replace backend authentication.
- Change the server role.
- Recover a revoked token.
- Authorize a high-risk admin action without server policy.

Provide fallback and handle biometric enrollment changes. Clearly distinguish
“unlock app” from “sign in.”

## 19. Dependency and build security

- Commit lockfiles.
- Pin Expo-compatible native packages through `npx expo install`.
- Run dependency audit and license review.
- Use TypeScript strict mode and lint rules against unsafe patterns.
- Restrict EAS/CI permissions.
- Protect signing credentials and app-store accounts with MFA.
- Review config plugins and native code changes.
- Generate and retain software bill of materials if organizational policy
  requires it.
- Verify production artifacts do not contain `.env`, source maps with secrets,
  test credentials, or debug menus.

## 20. Privacy controls and user rights

The product must document:

- What account/profile data is collected.
- Why location is used.
- How crop images and AI prompts are processed.
- Which providers receive data through the backend.
- Notification behavior.
- Analytics/crash reporting.
- Retention and deletion.
- Contact/support process.

Required product controls:

- View/update profile.
- Clear local cache and AI history.
- Disable optional notifications/voice/location use.
- Request account deletion.
- Export data when required by product/legal policy.
- Display privacy policy version and effective date.

BACKEND GAP: account deletion request and data export endpoints do not exist.

## 21. Security test requirements

- Static secret scan on repository and built bundle.
- Dependency vulnerability scan.
- Authentication and refresh-token tests.
- OTP brute-force/rate-limit tests.
- BOLA/IDOR tests for every identifier route.
- Role-permission matrix tests.
- SQL/query response field review.
- Upload abuse tests.
- Duplicate/idempotency tests.
- Deep-link fuzzing.
- Local storage inspection on real devices.
- Log/crash redaction tests.
- TLS/cleartext configuration review.
- Logout/revocation tests.
- Admin audit completeness tests.

## 22. Release blockers

Production release is blocked until:

- All exposed credentials are rotated and removed.
- Direct client AI key use is eliminated.
- Refresh-token/device-session lifecycle exists.
- Bearer logout/revocation works.
- Super-admin/user responses cannot expose password hashes.
- Admin user schema/query mismatch is corrected.
- Push and upload security contracts are implemented for required features.
- Order/idempotency and authorization tests pass.
- Privacy policy accurately reflects data flows.
- No high-severity unresolved security finding remains.
