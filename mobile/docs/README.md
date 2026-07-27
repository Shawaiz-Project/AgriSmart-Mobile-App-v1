# AgriSmart React Native Mobile — Documentation Index

> Complete implementation specification for Android and iOS.
>
> Prepared from the current AgriSmart web, admin, and unified backend codebase.
> Platform guidance was reviewed against official React Native and Expo
> documentation on 24 July 2026.

This folder is the source of truth for building the complete AgriSmart project
as a React Native mobile application. The target is a production Expo app with
role-based experiences for farmers, buyers, and administrative users, backed by
the existing `backend/` service.

## Recommended product shape

Build one native application with three protected experiences:

- Farmer experience.
- Buyer experience.
- Admin experience for `admin`, `super_admin`, `moderator`, `support`, and
  `analyst` roles.

The role returned by the backend determines the available navigation tree. All
authorization must still be enforced by the backend; hiding a mobile screen is
not a security boundary.

## Documentation set

Read the documents in this order:

| Document | Purpose |
| --- | --- |
| [01-product-scope.md](01-product-scope.md) | Product goals, roles, complete scope, exclusions, and parity matrix |
| [02-architecture-and-stack.md](02-architecture-and-stack.md) | Mobile architecture, technology decisions, folder layout, and dependencies |
| [03-navigation-and-screens.md](03-navigation-and-screens.md) | Complete route tree and screen-by-screen specifications |
| [04-feature-requirements.md](04-feature-requirements.md) | Detailed behavior for every user and admin feature |
| [05-api-integration.md](05-api-integration.md) | API client, endpoint mapping, request/response handling, and typed contracts |
| [06-local-data-and-offline-sync.md](06-local-data-and-offline-sync.md) | SQLite model, caching, outbox, synchronization, and conflict rules |
| [07-design-system-accessibility-i18n.md](07-design-system-accessibility-i18n.md) | Tokens, components, responsive UI, Urdu/RTL, accessibility, and motion |
| [08-auth-security-and-privacy.md](08-auth-security-and-privacy.md) | Secure authentication, token storage, permissions, privacy, and threat controls |
| [09-native-capabilities.md](09-native-capabilities.md) | Camera, images, location, push notifications, deep links, sharing, and haptics |
| [10-testing-and-quality.md](10-testing-and-quality.md) | Unit, integration, E2E, device, accessibility, performance, and release testing |
| [11-build-release-and-operations.md](11-build-release-and-operations.md) | Environments, EAS Build, store release, updates, observability, and support |
| [12-implementation-roadmap.md](12-implementation-roadmap.md) | Delivery phases, milestones, sequencing, risks, and definition of done |
| [13-backend-mobile-readiness.md](13-backend-mobile-readiness.md) | Required backend changes for robust mobile behavior |
| [14-acceptance-criteria.md](14-acceptance-criteria.md) | Testable completion criteria for the complete application |
| [15-official-references.md](15-official-references.md) | Official React Native, Expo, and TanStack references |

## Core architectural decision

Use Expo as the React Native framework and Expo Router for navigation.

This follows current React Native guidance, which recommends using a framework
such as Expo for new applications. Expo Router provides file-based routes,
native stacks/tabs, typed routes, deep linking, and route-level organization.

Baseline:

- React Native with TypeScript.
- Expo SDK 57 baseline at the time this document was written; confirm the
  current stable SDK before scaffolding.
- Expo Router.
- TanStack Query for remote/server state.
- Expo SQLite for durable local application data and the offline outbox.
- Expo SecureStore for access and refresh tokens only.
- React Hook Form and Zod for forms and validation.
- i18next/react-i18next for English and Urdu.
- EAS Build, Submit, and Update for distribution.

## Source systems

The mobile app reuses:

- `backend/` as the single API.
- `/api/v1` for farmer and buyer endpoints.
- `/api/v1/admin` for administrative endpoints.
- PostgreSQL/Neon as the server source of truth.
- Redis, AMIS, OpenWeather, SMTP, Gemini/OpenAI, and backend notification
  services already used by the web platform.

The mobile app must never contain provider secrets. AI, weather, email, and
market-service credentials belong only on the backend.

## Definition of “complete”

The mobile project is complete when:

- Every supported user can authenticate securely.
- Farmer and buyer feature parity is achieved.
- Admin users can access the documented mobile admin workflows.
- Core read experiences work with poor or absent connectivity.
- Offline mutations are queued safely and synchronized.
- Camera crop scanning, location, notifications, and deep links work on real
  Android and iOS devices.
- English and Urdu/RTL are fully supported.
- Accessibility and performance acceptance criteria pass.
- Production Android and iOS builds are signed, tested, and store-ready.
- No credentials or personally identifiable information are exposed in logs,
  bundles, analytics, or crash reports.

## Documentation conventions

- **Required** means part of the release definition of done.
- **Recommended** means the preferred production design.
- **Optional** means useful but not required for the first store release.
- **Backend gap** means the current API needs additional work before the mobile
  feature can be production-complete.
- Server data is authoritative unless a section explicitly states otherwise.

## Important current-project risks

Resolve these before mobile production release:

- Revoke and remove the Gemini key hardcoded in the current web
  `AIAssistant.tsx`.
- Add refresh-token rotation and device sessions.
- Add push-token registration and notification preference endpoints.
- Add idempotency support for offline mutations.
- Add persistent disease-scan history and object-storage uploads.
- Correct the admin order status mismatch (`accepted` versus `confirmed`).
- Replace generic placeholder admin routes with real domain workflows.
- Expand automated backend tests and OpenAPI coverage.

