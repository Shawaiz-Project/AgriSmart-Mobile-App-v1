# 02 — Architecture and Technology Stack

## 1. Architecture decision

Use Expo as the React Native framework and Expo Router as the navigation layer.
This is the recommended path for a new React Native application and provides
managed native modules, file-based routing, typed links, deep linking,
development builds, and EAS release tooling.

The mobile app is a client of the existing unified Express backend. PostgreSQL
remains the system of record. The mobile SQLite database is a cache and offline
work queue, not an independent source of business truth.

```mermaid
flowchart TB
    UI["Screens and components"] --> VM["Feature hooks / view models"]
    VM --> Q["TanStack Query"]
    VM --> REPO["Local repositories"]
    Q --> API["Typed API client"]
    API --> B["Unified Express backend"]
    B --> PG["PostgreSQL / Neon"]
    B --> EXT["AMIS, OpenWeather, AI, SMTP, Redis"]
    REPO --> SQL["Expo SQLite"]
    VM --> OUTBOX["Offline outbox"]
    OUTBOX --> SYNC["Sync coordinator"]
    SYNC --> API
    AUTH["Auth service"] --> SECURE["Expo SecureStore"]
    PUSH["Push service"] --> NOTIF["Expo Notifications"]
```

## 2. Application shells

The app contains route groups:

- `(public)` — welcome, login, signup, OTP, reset, and legal pages.
- `(app)` — farmer and buyer application.
- `(admin)` — administrative application.
- Shared modals for filters, forms, image preview, and confirmation.

Session bootstrap chooses a route group:

1. Load the token from SecureStore.
2. If absent, enter `(public)`.
3. Call `/auth/me` or `/admin/auth/me`.
4. If the role is administrative, enter `(admin)`.
5. If the role is farmer/buyer, enter `(app)`.
6. On `401`, clear the secure session and return to login.
7. When offline, use the last verified local session only for cached read
   access; sensitive writes remain queued or blocked according to policy.

## 3. Recommended stack

### Framework and navigation

- `expo`
- `react`
- `react-native`
- `expo-router`
- `react-native-screens`
- `react-native-safe-area-context`
- `react-native-gesture-handler`
- `react-native-reanimated`

### Server state and networking

- `@tanstack/react-query`
- Native `fetch` through a small typed API wrapper.
- `@react-native-community/netinfo` or `expo-network` for connection status.
- Zod for runtime response validation at trust boundaries.

TanStack Query must integrate with:

- React Native `AppState` through `focusManager`.
- Network state through `onlineManager`.
- Screen-focus refresh where data freshness requires it.

### Forms and validation

- `react-hook-form`
- `@hookform/resolvers`
- `zod`

Mobile validation should mirror backend validation but never replace it.

### Local persistence

- `expo-secure-store` for access/refresh tokens and device-session identifiers.
- `expo-sqlite` for entity cache, user preferences, drafts, sync metadata, and
  mutation outbox.
- Optional SQLCipher in development builds if the threat model requires local
  database encryption.

Do not place:

- Access tokens in SQLite.
- Sensitive tokens in AsyncStorage.
- Provider secrets in any client storage.

### Native capabilities

- `expo-camera`
- `expo-image-picker`
- `expo-image-manipulator`
- `expo-file-system`
- `expo-location`
- `expo-notifications`
- `expo-device`
- `expo-constants`
- `expo-localization`
- `expo-haptics`
- `expo-sharing`
- `expo-linking`
- `expo-speech` if text-to-speech is retained
- `expo-updates`

### Localization

- `i18next`
- `react-i18next`
- Expo Localization for device locale discovery.
- Bundled English and Urdu resource files.

### Quality

- ESLint.
- Prettier.
- TypeScript strict mode.
- Jest with React Native Testing Library.
- Maestro or Detox for device E2E tests.
- Mock Service Worker-compatible test adapters or explicit fetch mocks.
- EAS build profiles for development, preview, and production.

## 4. Suggested mobile folder structure

The implementation should replace the current placeholder contents of
`mobile/`, while retaining this documentation:

```text
mobile/
├── app.config.ts
├── eas.json
├── package.json
├── tsconfig.json
├── assets/
│   ├── fonts/
│   ├── icons/
│   ├── images/
│   └── animations/
├── docs/
├── src/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── +not-found.tsx
│   │   ├── (public)/
│   │   ├── (app)/
│   │   ├── (admin)/
│   │   └── modal/
│   ├── components/
│   │   ├── base/
│   │   ├── forms/
│   │   ├── feedback/
│   │   ├── charts/
│   │   └── domain/
│   ├── features/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── farms/
│   │   ├── crops/
│   │   ├── scan/
│   │   ├── weather/
│   │   ├── market-prices/
│   │   ├── marketplace/
│   │   ├── orders/
│   │   ├── notifications/
│   │   ├── ai/
│   │   ├── analytics/
│   │   ├── profile/
│   │   ├── settings/
│   │   └── admin/
│   ├── api/
│   │   ├── client.ts
│   │   ├── endpoints/
│   │   ├── schemas/
│   │   └── types.ts
│   ├── auth/
│   │   ├── auth-provider.tsx
│   │   ├── session.ts
│   │   └── secure-token-store.ts
│   ├── db/
│   │   ├── migrations/
│   │   ├── schema.ts
│   │   ├── repositories/
│   │   └── outbox/
│   ├── sync/
│   │   ├── coordinator.ts
│   │   ├── conflict-policy.ts
│   │   └── connectivity.ts
│   ├── notifications/
│   ├── i18n/
│   │   ├── en.json
│   │   ├── ur.json
│   │   └── index.ts
│   ├── theme/
│   ├── hooks/
│   ├── utils/
│   ├── constants/
│   └── test/
└── scripts/
```

Only route files and layout files belong inside `src/app`. Reusable components,
data access, business logic, and feature code remain outside the route tree.

## 5. Layer responsibilities

### Route layer

- Defines path, layout, header, tabs, modal presentation, and route guards.
- Reads route parameters.
- Composes feature screens.
- Contains minimal business logic.

### Feature layer

- Owns screen-specific hooks, forms, view models, and domain components.
- Converts API/local data into display models.
- Defines feature-level cache keys.
- Exposes actions with loading, error, and offline states.

### API layer

- Adds API base URL.
- Adds bearer token.
- Adds request ID and idempotency headers when required.
- Applies timeouts and cancellation.
- Parses JSON.
- Normalizes API errors.
- Validates critical responses.
- Never displays UI directly.

### Repository layer

- Reads/writes SQLite entities.
- Maintains cache metadata.
- Stores drafts.
- Writes and updates outbox entries.
- Provides transactions.

### Sync layer

- Watches connectivity and app focus.
- Uploads pending mutations in dependency order.
- Retries transient failures.
- Stops and requests user action on permanent validation/conflict failures.
- Refreshes server state after success.

### Security layer

- Owns SecureStore access.
- Clears secrets on logout.
- Blocks sensitive logging.
- Applies role/session policy.
- Coordinates optional biometric unlock.

## 6. State-management rules

Use the smallest correct state owner:

- Remote records: TanStack Query plus SQLite persistence.
- Form state: React Hook Form.
- Authentication: Auth provider.
- Settings: Settings provider backed by SQLite key-value storage.
- Temporary component state: local React state.
- Route state: Expo Router search/path parameters.
- Offline mutations: SQLite outbox.

Avoid one large global store. Do not duplicate query data into a second global
state container.

## 7. Environment model

Use three release channels:

- Development.
- Preview/staging.
- Production.

Safe mobile configuration:

- API base URL.
- App environment name.
- Observability DSN intended for client distribution.
- Feature-flag endpoint.

Never include:

- JWT signing secrets.
- AI keys.
- OpenWeather keys.
- SMTP credentials.
- database URLs.
- private admin tokens.

## 8. Rendering and performance rules

- Use `FlatList` or `FlashList` for long collections.
- Provide stable item keys.
- Paginate admin and marketplace results.
- Keep list rows memoizable and lightweight.
- Resize/compress scan and listing images before upload.
- Avoid large base64 objects in React state.
- Use native-driver/Reanimated animations.
- Respect reduced-motion settings.
- Defer noncritical synchronization until after first interactive render.
- Cache fonts and essential assets in the build.
- Avoid synchronous SecureStore/SQLite calls on interactive paths.

## 9. Error model

Every feature must distinguish:

- Initial loading.
- Pull-to-refresh.
- Empty data.
- Offline cached data.
- Queued offline change.
- Validation error.
- Authentication expiration.
- Authorization failure.
- Conflict.
- Rate limit.
- Provider unavailable.
- Generic server failure.

Errors should map to a normalized structure:

```ts
type AppError = {
  kind:
    | "network"
    | "timeout"
    | "validation"
    | "authentication"
    | "authorization"
    | "notFound"
    | "conflict"
    | "rateLimit"
    | "server"
    | "unknown";
  status?: number;
  message: string;
  requestId?: string;
  retryAfterSeconds?: number;
  fieldErrors?: Record<string, string[]>;
};
```

Display the backend `requestId` in a copyable support-details section, not in
the primary user-facing error text.

## 10. Version policy

- Pin the Expo SDK and compatible native packages through `npx expo install`.
- Use `npx expo install --check` in CI.
- Upgrade one Expo SDK at a time.
- Treat native dependency or permission changes as new binary releases.
- Use EAS Update only for compatible JavaScript, styling, translation, and
  asset changes.
- Keep API contracts backward compatible with at least the currently supported
  store version.

