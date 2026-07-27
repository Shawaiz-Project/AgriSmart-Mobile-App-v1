# 12 — Implementation Roadmap

## 1. Delivery strategy

Build AgriSmart as vertical, testable slices rather than creating every screen
first and integrating the backend later. Each phase ends with demonstrable
behavior, automated tests, and an explicit readiness gate.

Parallel workstreams:

- Mobile foundation and design system.
- Backend mobile readiness.
- Farmer/buyer feature implementation.
- Admin workflows.
- Offline/sync.
- Native capabilities.
- Quality, security, release, and operations.

Production release requires completion of all P0 backend and security work even
if the related mobile UI appears complete.

## 2. Priority definitions

- **P0** — blocks secure production release or core app operation.
- **P1** — required feature parity for first release.
- **P2** — recommended enhancement after stable first release.
- **Phased** — keep hidden/read-only until dependency is complete.

## 3. Phase 0 — Repository and credential safety

### Work

- Remove `backend/.env` from tracked/shared project artifacts.
- Revoke and rotate exposed database, JWT, SMTP, weather, AI, Redis, and seed
  credentials as applicable.
- Revoke the hardcoded Gemini key in web `AIAssistant.tsx`.
- Remove direct client provider calls.
- Add secret scanning and `.env.example` with names only.
- Establish protected development, preview, and production environments.
- Record source-control baseline and owners.

### Exit gate

- Secret scan passes.
- Old exposed credentials no longer work.
- Web and backend operate using managed environment configuration.
- No provider secret is needed by mobile.

## 4. Phase 1 — Mobile foundation

### Work

- Scaffold Expo SDK 57 development-build project.
- Configure Expo Router under `src/app`.
- Add TypeScript strict mode, lint, format, Jest, and CI.
- Add app config and EAS profiles.
- Establish theme, English/Urdu resources, RTL strategy, safe areas, and base
  components.
- Add API client, normalized errors, request IDs, cancellation, and Zod.
- Add SecureStore service.
- Add SQLite migrations/repositories.
- Add TanStack Query AppState/network integration.
- Implement splash/bootstrap/not-found/public shell.

### Demonstration

- App launches on real Android and iOS development builds.
- English/Urdu/theme switch works.
- API health/config request works by environment.
- SQLite migration and cached welcome/legal content work offline.

### Exit gate

- Foundation tests pass.
- No protected feature depends on mock session state.
- Native builds are reproducible.

## 5. Phase 2 — Backend session readiness and authentication

### Backend P0

- Add refresh-token rotation and device sessions.
- Add bearer logout/revoke/revoke-all.
- Separate OTP registration/login/reset behavior.
- Strengthen password policy.
- Add mobile config endpoint.
- Complete auth OpenAPI/contracts and tests.
- Add admin MFA plan/implementation before admin production release.

### Mobile P0/P1

- Welcome.
- Signup.
- Login.
- OTP request/verify.
- Forgot/reset password.
- Session bootstrap and refresh mutex.
- Offline cached read-only session.
- Role routing.
- Logout and account cache policy.
- Bundled privacy/terms with version.

### Exit gate

- Full auth E2E passes.
- Revoked session cannot access API.
- Back navigation cannot reveal protected screens after logout.
- OTP cannot implicitly create an account in login flow.

## 6. Phase 3 — Core farmer data

### Mobile

- Farmer/buyer tab shell.
- Home dashboard base.
- Farms list/detail/create/edit/delete.
- Crops list/create/edit/delete and detail from cache.
- Profile and local settings.
- Draft persistence.
- Core offline reads.

### Backend

- Add crop detail endpoint.
- Validate crop update.
- Add entity version/ETag fields.
- Normalize pagination envelopes.
- Add idempotency framework for eligible mutations.
- Add farm/crop contract tests.

### Exit gate

- Farmer can complete farm/crop lifecycle online.
- Cached farms/crops work offline.
- Drafts survive restart.
- Ownership tests pass.

## 7. Phase 4 — Weather and AMIS prices

### Mobile

- Contextual location permission.
- City search and cached weather.
- Weather detail/hourly/daily.
- Latest market prices.
- City/crop filters.
- Trend chart and accessible table.
- Dashboard weather and price cards.

### Backend

- Correct weather unit naming/conversion behavior.
- Add provider timeout/cache/stale metadata consistently.
- Consolidate admin market-price routes/roles.
- Ensure AMIS sync logs and errors are stable.

### Exit gate

- Weather has manual fallback.
- Stale data is clearly labeled.
- Market trend chart and text summary agree.
- Provider outages do not break navigation.

## 8. Phase 5 — Marketplace browsing and seller listings

### Mobile

- Marketplace search/filter/pagination.
- Listing detail and share link.
- My listings.
- Listing draft.
- Create/edit/delete/activate controls after media support.
- Multi-image picker, reorder, local file lifecycle.

### Backend P0/P1

- Remove public seller email from listing detail.
- Add total/cursor pagination.
- Add authenticated media upload/object storage.
- Add media ownership, validation, cleanup, and signed access.
- Add listing version/conflict support.

### Exit gate

- Listing images upload from real Android/iOS.
- No arbitrary client URL is required.
- Seller can manage listings.
- Public sharing opens a safe deep link/web fallback.

## 9. Phase 6 — Orders and notifications

### Mobile

- Buyer/seller order lists.
- Listing quantity/address confirmation.
- Order creation.
- Detail/status timeline.
- Allowed buyer/seller actions.
- Notification inbox/read state/deep links.
- Push permission education and preferences UI.

### Backend P0

- Add order idempotency.
- Enforce complete transition graph.
- Restore/reserve stock correctly on cancellation/failure.
- Prevent duplicate notifications.
- Add order detail endpoint.
- Add push device registration/preferences.
- Deliver push and record outcomes.
- Replace JWT query-string SSE pattern if foreground streaming remains.

### Exit gate

- Duplicate retry cannot create two orders.
- Stock remains correct across cancel/concurrency tests.
- Push opens the correct route from killed/background/foreground states.
- Order permissions pass for buyer, seller, other user, and admin.

## 10. Phase 7 — Disease scanner and AI advisor

### Mobile

- Camera/gallery permission flows.
- Image preview/compression/upload.
- Scan result with disclaimer and malformed response handling.
- Scan history/detail/deep link after backend support.
- AI advisor conversation, retry, clear, and optional voice settings.

### Backend P0/P1

- Persist scan reports.
- Link scan to user/crop/media.
- Add scan list/detail/delete retention APIs.
- Add stable structured output validation.
- Add provider timeout/rate-limit/error codes.
- Add AI privacy/retention controls.
- Ensure no direct client key usage remains.

### Exit gate

- Scanner works on real devices and files stay within limit.
- Reports are durable and authorized.
- AI/provider failure is recoverable.
- No provider secret exists in mobile bundle.

## 11. Phase 8 — Analytics, subscription presentation, and help

### Mobile

- User analytics composition.
- Accessible charts/tables.
- Subscription plan/current-plan presentation only from reliable data.
- Bundled FAQs and diagnostics.
- Support ticket UI after APIs exist.

### Backend

- Add user subscription/current entitlement endpoint.
- Decide app-store billing/payment architecture.
- Add user support create/list/detail/reply endpoints.
- Add account deletion request and data export workflows.
- Add analytics aggregation only where needed.

### Exit gate

- No fake purchase or entitlement state.
- Support ticket lifecycle works if included.
- Analytics values have sources/timestamps.

## 12. Phase 9 — Offline mutation synchronization

### Backend P0

- Idempotency store.
- Client mutation IDs.
- Version/ETag conflict support.
- Stable deletion/conflict responses.
- Upload resume/finalization policy.

### Mobile

- Outbox schema and coordinator.
- Farm/crop/profile/listing eligible queues.
- Dependency resolution/local ID mapping.
- Retry and user-visible blocked states.
- Conflict comparison/resolution.
- Storage quota/orphan cleanup.

### Exclusions

Keep orders, subscriptions, security changes, deletes, and admin mutations
online-only unless separately approved.

### Exit gate

- Network ambiguity cannot duplicate records.
- Dependent farm/crop sync works.
- Conflicts are explicit.
- Pending work survives restart and is visible.

## 13. Phase 10 — Admin mobile experience

### Backend P0/P1

- Fix missing `country` query or add schema intentionally.
- Remove all password hash exposure.
- Add granular permissions.
- Add admin MFA/reauth.
- Validate order status and all admin inputs.
- Replace placeholder domain routes with real contracts.
- Add single-record detail and audit reason fields.

### Mobile

- Admin shell and overview.
- Users.
- Farms/crops review.
- Listing moderation.
- Orders.
- Market prices and sync logs.
- Audit logs.
- Support/subscription/notification modules only when real APIs exist.
- Hide unavailable modules by capability/permission.

### Exit gate

- Role matrix tests pass.
- No placeholder metric is unlabeled.
- No sensitive raw row is exposed.
- Consequential actions are audited.

## 14. Phase 11 — Hardening and release candidate

### Work

- Full device/E2E matrix.
- Urdu/RTL review.
- Accessibility review.
- Performance profiling and list/image optimization.
- Security testing and penetration review as appropriate.
- Store privacy/data-safety review.
- Push and deep-link production verification.
- Offline chaos tests.
- Observability dashboards and runbooks.
- Production EAS builds and internal store testing.

### Exit gate

- All acceptance criteria in document 14 pass.
- No blocker/critical defect.
- Backend/mobile compatibility recorded.
- Rollback and incident procedures verified.

## 15. Phase 12 — Production rollout and stabilization

### Work

- Staged rollout.
- Monitor crash, ANR/hang, auth, API, sync, push, and scan metrics.
- Pause criteria available.
- Resolve release-only issues.
- Expand rollout after gate review.
- Collect structured farmer/buyer feedback.
- Prioritize P2 roadmap without destabilizing core flows.

### Completion

- Rollout reaches intended audience with acceptable quality metrics.
- Support and operations handoff complete.
- Post-release review documents defects, metrics, and next priorities.

## 16. Dependency graph

```mermaid
flowchart LR
  S[Credential safety] --> F[Mobile foundation]
  S --> A[Auth backend]
  F --> M[Core mobile features]
  A --> M
  M --> W[Weather and prices]
  M --> MP[Marketplace]
  MP --> U[Uploads]
  U --> O[Orders and push]
  U --> SC[Scanner]
  O --> SY[Offline sync]
  M --> AD[Admin]
  A --> AD
  SY --> RC[Release candidate]
  SC --> RC
  AD --> RC
  W --> RC
  O --> RC
```

## 17. Suggested team ownership

| Area | Primary ownership |
| --- | --- |
| Mobile architecture/router | Senior React Native engineer |
| Design system/a11y/i18n | Mobile UI engineer + designer + Urdu reviewer |
| API/auth/security | Backend engineer + security reviewer |
| SQLite/offline sync | Senior mobile/backend pair |
| Camera/uploads/scanner | Mobile engineer + backend/AI engineer |
| Push/deep links | Mobile/backend pair |
| Admin | Mobile/backend domain pair |
| Test automation | QA/SDET with feature engineers |
| EAS/stores/operations | Mobile lead + DevOps/release owner |

A small team may combine roles, but ownership and review responsibilities must
remain explicit.

## 18. Work item template

Every implementation ticket should include:

- User outcome.
- Source requirement/document section.
- Current backend capability.
- API contract.
- Online/offline behavior.
- English/Urdu text needs.
- Accessibility behavior.
- Analytics/privacy constraints.
- Tests.
- Acceptance criteria.
- Dependency and rollout flag.

## 19. Scope control

Do not add to first release without explicit approval:

- Background location.
- Real-time chat/community.
- Full native marketing site.
- In-app subscription purchase without entitlement architecture.
- Full CMS editor.
- Arbitrary admin SQL-like screens.
- Client-direct AI/weather/database access.
- Offline order placement without safe stock/idempotency design.

## 20. Program definition of done

The program is complete when:

- P0 credential/session/security work is complete.
- Farmer/buyer required parity is achieved.
- Required admin workflows use real authorized APIs.
- Offline reads and approved mutations are safe and honest.
- Camera, uploads, scan history, push, and deep links work end to end.
- English/Urdu/RTL and accessibility pass.
- Android/iOS production builds are signed and store-ready.
- Acceptance criteria pass with evidence.
- Operations and support can monitor and recover the service.
