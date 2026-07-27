# 06 — Local Data and Offline Synchronization

## 1. Objective

AgriSmart must remain useful in weak or intermittent connectivity without
misrepresenting local work as server-confirmed work. Expo SQLite is the durable
mobile cache and mutation outbox. PostgreSQL remains the source of truth.

Offline support is divided into three levels:

1. **Offline read** — previously synchronized data remains viewable.
2. **Offline draft** — incomplete forms and images are retained locally but not
   represented as server records.
3. **Offline mutation** — a complete operation is queued for later server sync.

Level 3 MUST not ship for a mutation until the backend supports idempotency,
conflict detection, and stable client mutation identifiers.

## 2. Data ownership rules

| Data | Authoritative owner | Mobile behavior |
| --- | --- | --- |
| Access/refresh tokens | Backend/session service | SecureStore only |
| User role and authorization | Backend | Cache last verified role for offline routing only |
| Farms, crops, listings, orders | PostgreSQL | SQLite cache; server wins unless conflict policy says otherwise |
| Market prices | Backend/AMIS snapshots | Read-only cache |
| Weather | Backend/provider | Time-bounded cache |
| Notifications | Backend | Cached inbox; local read intent may queue after support exists |
| Draft forms | Mobile | Local until submitted |
| Pending mutations | Mobile outbox + server idempotency | Reconciled on success |
| User settings | Mobile, with selected server fields | Local-first |
| AI chat history | Mobile unless backend conversation storage is added | User-clearable local data |
| Crop scan history | Backend after readiness work | Local draft/result cache until persisted |

## 3. SQLite database organization

Recommended database name:

```text
agrismart.db
```

Use one database with user-scoped rows. Every user-specific table MUST contain a
`user_id` or `account_scope` column so data from one account cannot appear under
another account after sign-out or role change.

Suggested migration folders:

```text
src/db/
├── index.ts
├── schema.ts
├── migrations/
│   ├── 0001-initial.ts
│   ├── 0002-outbox.ts
│   ├── 0003-scans.ts
│   └── index.ts
├── repositories/
├── outbox/
└── maintenance/
```

Migrations MUST:

- Run transactionally when SQLite permits.
- Be monotonic and immutable after release.
- Store the applied version.
- Be recoverable from interruption.
- Never silently drop user drafts or pending mutations.
- Be tested from every supported previous production version.

## 4. Proposed local schema

The exact SQL may be adapted to Expo SQLite APIs, but the following logical
schema is required.

### 4.1 Metadata and settings

```sql
CREATE TABLE app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE settings (
  user_id TEXT NOT NULL,
  key TEXT NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, key)
);
```

Use `user_id='device'` for pre-authentication settings such as language and
appearance.

### 4.2 Session metadata

```sql
CREATE TABLE cached_sessions (
  user_id TEXT PRIMARY KEY,
  email TEXT,
  name TEXT,
  role TEXT NOT NULL,
  avatar_url TEXT,
  last_verified_at TEXT NOT NULL,
  offline_access_until TEXT,
  app_environment TEXT NOT NULL
);
```

This table MUST NOT contain bearer or refresh tokens.

### 4.3 Entity caches

Common columns:

```sql
server_id TEXT PRIMARY KEY,
user_id TEXT NOT NULL,
data_json TEXT NOT NULL,
server_updated_at TEXT,
server_version TEXT,
synced_at TEXT NOT NULL,
is_deleted INTEGER NOT NULL DEFAULT 0,
local_state TEXT NOT NULL DEFAULT 'synced'
```

Recommended tables:

- `farms_cache`
- `crops_cache`
- `listings_cache`
- `orders_cache`
- `notifications_cache`
- `market_prices_cache`
- `weather_cache`
- `dashboard_cache`
- `admin_records_cache` only for explicitly supported admin modules

For query performance, frequently filtered values SHOULD also be normalized into
columns instead of only storing JSON. Examples:

```sql
CREATE TABLE farms_cache (
  server_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  area_acres REAL NOT NULL,
  address TEXT,
  data_json TEXT NOT NULL,
  server_updated_at TEXT,
  server_version TEXT,
  synced_at TEXT NOT NULL,
  local_state TEXT NOT NULL DEFAULT 'synced'
);
CREATE INDEX idx_farms_user_name ON farms_cache(user_id, name);
```

### 4.4 Drafts

```sql
CREATE TABLE drafts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  feature TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  server_id TEXT,
  payload_json TEXT NOT NULL,
  local_file_refs_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  expires_at TEXT
);
CREATE INDEX idx_drafts_user_feature ON drafts(user_id, feature);
```

Draft IDs are client UUIDs. Drafts MUST be recoverable after app restart and
must be deletable by the user.

### 4.5 Outbox

```sql
CREATE TABLE outbox (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_local_id TEXT,
  entity_server_id TEXT,
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL,
  payload_json TEXT,
  headers_json TEXT,
  file_refs_json TEXT,
  depends_on_json TEXT,
  idempotency_key TEXT NOT NULL,
  base_server_version TEXT,
  state TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT,
  last_error_kind TEXT,
  last_error_message TEXT,
  last_request_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_outbox_ready
  ON outbox(user_id, state, next_attempt_at, created_at);
```

Allowed states:

- `queued`
- `processing`
- `retry_wait`
- `blocked_dependency`
- `blocked_conflict`
- `blocked_validation`
- `succeeded`
- `cancelled`

A record MUST never disappear silently. Completed rows may be retained for a
short audit/reconciliation period before cleanup.

### 4.6 Local ID mapping

```sql
CREATE TABLE id_map (
  user_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  local_id TEXT NOT NULL,
  server_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, entity_type, local_id)
);
```

This permits an offline-created crop to depend on an offline-created farm after
both operations are eventually accepted by the server.

### 4.7 Sync checkpoints

```sql
CREATE TABLE sync_checkpoints (
  user_id TEXT NOT NULL,
  resource TEXT NOT NULL,
  cursor TEXT,
  etag TEXT,
  last_success_at TEXT,
  last_attempt_at TEXT,
  last_error TEXT,
  PRIMARY KEY (user_id, resource)
);
```

Current APIs do not expose delta cursors or ETags. Initially, checkpoint data is
used only for freshness and diagnostics. Backend delta support is recommended.

## 5. Cache policy

Suggested defaults are product decisions and should be remotely configurable.

| Resource | Fresh online window | Offline retention | Notes |
| --- | ---: | ---: | --- |
| Session profile | 5 minutes | Until logout/expiry policy | Revalidate on foreground when online |
| Dashboard | 2 minutes | 7 days | Show stale timestamp |
| Farms/crops | 5 minutes | Until user clears or account logout policy | Core offline read |
| Marketplace list | 2 minutes | 24 hours | Stock can change rapidly |
| Listing detail | 1 minute | 24 hours | Revalidate before order |
| Orders | 1 minute | 30 days | Status-sensitive |
| Notifications | 1 minute | 30 days or latest 500 locally | Current server returns 100 |
| Market prices | 30 minutes | 90 days | Historical trends useful offline |
| Current weather | 30 minutes | 24 hours | Strong stale warning after threshold |
| Forecast | 3 hours | 3 days | Never present expired forecast as current |
| Admin data | 30–60 seconds | Minimal | Avoid broad sensitive retention |
| AI chat | Local only | User-controlled | Encrypt DB if threat model requires |
| Drafts | N/A | 30 days default | Warn before cleanup |

## 6. Read path

Recommended stale-while-revalidate sequence:

1. Read local repository immediately.
2. Render cached data and freshness state.
3. If online and query is stale, request server data.
4. Validate response.
5. Write server response and sync metadata in one transaction.
6. Update UI from repository/query cache.
7. On network failure, retain cached data and show non-blocking status.

The UI MUST distinguish:

- `fresh`
- `stale`
- `offline`
- `pending local change`
- `conflict`

## 7. Mutation policy by feature

### 7.1 Safe draft-only operations now

These can be implemented without backend idempotency because they are not
claimed as server changes:

- Farm draft.
- Crop draft.
- Listing draft.
- Profile edit draft.
- AI message draft.
- Crop image selection and prepared local scan draft.

### 7.2 Candidate offline mutations after backend readiness

- Create/update farm.
- Create/update crop.
- Create/update listing after media upload support.
- Mark notification read.
- Update non-sensitive profile/settings fields.

### 7.3 Keep online-only

Unless a stronger transactional design is added:

- Order creation.
- Order status changes.
- Listing deletion.
- Farm/crop deletion.
- Subscription purchase/restore/cancel.
- Admin destructive or moderation actions.
- Password, OTP, role, or security changes.
- Manual AMIS server synchronization.

## 8. Sync coordinator

Responsibilities:

- Subscribe to connectivity changes.
- Trigger after app becomes active.
- Trigger after successful authentication/session refresh.
- Respect battery/network constraints for uploads.
- Process one user scope at a time.
- Resolve dependencies.
- Use idempotency keys.
- Stop on authentication expiration.
- Apply bounded retries.
- Reconcile server state after success.
- Surface blocked operations.

Pseudo-flow:

```ts
async function runSync(userId: string) {
  if (!connectivity.isInternetReachable()) return;
  if (!session.isUsable()) return;
  if (syncLock.isHeld(userId)) return;

  await syncLock.withLock(userId, async () => {
    const items = await outboxRepo.getRunnable(userId);

    for (const item of topologicalSort(items)) {
      if (!(await dependenciesResolved(item))) {
        await outboxRepo.markBlockedDependency(item.id);
        continue;
      }

      try {
        await outboxRepo.markProcessing(item.id);
        const request = await materializeIdsAndFiles(item);
        const response = await api.execute(request);
        await db.withTransaction(async () => {
          await reconcileEntity(item, response);
          await outboxRepo.markSucceeded(item.id, response.requestId);
        });
      } catch (error) {
        await handleSyncError(item, normalizeError(error));
        if (isAuthenticationError(error)) break;
      }
    }
  });
}
```

## 9. Retry policy

Use exponential backoff with jitter for transient failures.

Example sequence:

- 15 seconds.
- 1 minute.
- 5 minutes.
- 15 minutes.
- 1 hour.
- 6 hours.

Rules:

- Cap attempts or move to a user-visible blocked state.
- `400` validation: no automatic retry.
- `401`: pause all and require session repair.
- `403`: block and explain authorization changed.
- `404`: conflict/deleted dependency decision.
- `409`/`412`: conflict workflow.
- `429`: honor retry metadata.
- `5xx`/network/timeout: retry if operation is idempotent.

## 10. Conflict detection

Required backend support:

- Entity version, revision, or reliable `updated_at`/ETag.
- `If-Match` or base-version request.
- `409 Conflict` or `412 Precondition Failed` with current server record.

Recommended conflict rules:

| Entity/action | Policy |
| --- | --- |
| Farm text fields | Field comparison; user chooses local/server when both changed |
| Crop notes/details | Merge non-overlapping fields; prompt on overlap |
| Listing price/quantity | Server wins by default; user reviews and resubmits |
| Profile | Field-level merge |
| Notification read | Read wins; idempotent |
| Delete vs local edit | Server deletion wins; offer copy to new draft |
| Order | Server always wins; no offline mutation |

Never use last-write-wins blindly for stock, orders, money, permissions, or admin
records.

## 11. Temporary IDs and dependencies

Offline-created entities use UUID local IDs.

Example:

1. User creates farm `local-farm-A` offline.
2. User creates crop `local-crop-B` linked to `local-farm-A`.
3. Farm outbox item syncs first.
4. Server returns `server-farm-123`.
5. `id_map` records the mapping.
6. Crop payload is rewritten to `server-farm-123` before upload.
7. UI keeps stable local references until reconciliation completes.

Dependency cycles MUST be rejected during outbox creation.

## 12. File handling offline

For listing and scan images:

- Copy selected files into an app-controlled drafts directory.
- Record URI, MIME type, byte size, width, height, and checksum.
- Never rely permanently on temporary picker cache URIs.
- Do not store image bytes in SQLite or query cache.
- Remove orphan files after draft/outbox cleanup.
- Verify the file still exists before sync.
- Respect a configurable local storage quota.

Suggested states:

- `selected`
- `prepared`
- `uploading`
- `uploaded`
- `failed`
- `orphaned`

## 13. TanStack Query integration

TanStack Query is the in-memory server-state coordinator; SQLite is durable
storage.

Recommended approach:

- Feature query functions read through repositories.
- Network responses update SQLite before or alongside query cache.
- AppState drives `focusManager`.
- NetInfo/expo-network drives `onlineManager`.
- Do not rely only on generic query-cache persistence for domain synchronization.
- The outbox is explicit SQL, not paused mutations hidden inside memory.

Background sync SHOULD be triggered on focus and connectivity recovery. Platform
background tasks MAY improve delivery but cannot be guaranteed; the app must
complete sync when next opened.

## 14. Logout and multi-account handling

On logout:

- Delete all SecureStore credentials.
- Stop sync for the user.
- Clear in-memory queries.
- Mark local protected caches unavailable.
- Offer policy choices:
  - Remove cached account data immediately.
  - Keep encrypted offline data for fast re-login, only with explicit product
    approval and threat-model support.

Default recommended policy: delete user-specific drafts, outbox items, AI chat,
and protected caches on logout after warning about unsynced work. Never upload
pending work after logout under a different session.

## 15. Database security

SQLite is not a substitute for SecureStore.

- Tokens MUST stay in SecureStore.
- Minimize sensitive fields cached locally.
- Avoid retaining seller email, shipping address, support bodies, and admin data
  longer than needed.
- Consider SQLCipher only through a tested development build if the threat model
  requires database-at-rest encryption.
- Biometric unlock protects app access but does not replace platform storage
  security.
- Backups and device-transfer behavior must be reviewed for Android and iOS.

## 16. Storage maintenance

Provide a settings screen showing:

- Approximate cache size.
- Draft count.
- Pending sync count.
- Last successful sync.
- Blocked operation count.
- Clear downloaded cache action.
- Delete drafts action.

Maintenance jobs:

- Prune expired weather/listing caches.
- Retain useful AMIS history within policy.
- Remove orphan images.
- Compact database when safe.
- Keep blocked outbox rows until user resolves or deletes them.
- Never clear pending work silently due to low storage.

## 17. Offline UI language

Approved labels:

- “Available offline — last updated …”
- “Saved as draft on this device.”
- “Queued for sync — not yet sent.”
- “Sync failed — review required.”
- “Server changed this record — choose which version to keep.”

Avoid:

- “Saved” for an unconfirmed mutation.
- “Order placed” before server confirmation.
- “Uploaded” before object storage confirms completion.
- “Synced” based only on network availability.

## 18. Testing requirements

Test at minimum:

- Cold launch offline after previous authenticated use.
- First launch offline with no cache.
- Connectivity loss during every mutation stage.
- Duplicate retry after ambiguous response.
- Dependency chain with local farm and crop.
- Conflict response.
- Expired token while outbox contains work.
- User logout with pending work.
- Device restart during migration and during processing state.
- Missing local image file.
- Low-storage failure.
- Urdu/RTL status banners.
- Clock skew and stale timestamps.

## 19. Definition of done

Offline support is complete when:

- Core cached resources render without network.
- Every locally stored state is honestly labeled.
- Drafts survive restart.
- Outbox processing is transactional and idempotent.
- Duplicate server records cannot be created by retry.
- Conflicts do not silently overwrite important data.
- Pending work is visible and user-recoverable.
- Account data does not leak across users.
- Cleanup does not delete unsynced work.
- Real-device network interruption tests pass on Android and iOS.
