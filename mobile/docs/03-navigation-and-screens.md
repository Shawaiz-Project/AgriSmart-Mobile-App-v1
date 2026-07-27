# 03 — Navigation and Screen Specifications

## 1. Navigation principles

- Use Expo Router with typed routes.
- Use a native stack for drill-down flows.
- Use bottom tabs for the highest-frequency farmer/buyer destinations.
- Use a drawer or “More” stack for secondary destinations.
- Use role-based route groups for user and admin shells.
- Use native modals/sheets for filters, confirmation, and short forms.
- Every notification target must have a valid deep link.
- Android hardware back and iOS swipe-back must behave predictably.
- Unsaved forms must ask before discarding changes.

## 2. Proposed route tree

```text
src/app/
├── _layout.tsx
├── index.tsx
├── +not-found.tsx
├── (public)/
│   ├── _layout.tsx
│   ├── welcome.tsx
│   ├── login.tsx
│   ├── signup.tsx
│   ├── verify-otp.tsx
│   ├── forgot-password.tsx
│   ├── reset-password.tsx
│   ├── privacy.tsx
│   ├── terms.tsx
│   └── contact.tsx
├── (app)/
│   ├── _layout.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── farms.tsx
│   │   ├── scan.tsx
│   │   ├── market.tsx
│   │   └── more.tsx
│   ├── farms/
│   │   ├── new.tsx
│   │   ├── [farmId]/index.tsx
│   │   └── [farmId]/edit.tsx
│   ├── crops/
│   │   ├── index.tsx
│   │   ├── new.tsx
│   │   ├── [cropId]/index.tsx
│   │   └── [cropId]/edit.tsx
│   ├── scan/
│   │   ├── capture.tsx
│   │   ├── preview.tsx
│   │   ├── result.tsx
│   │   └── history.tsx
│   ├── weather/index.tsx
│   ├── prices/
│   │   ├── index.tsx
│   │   └── trends.tsx
│   ├── marketplace/
│   │   ├── index.tsx
│   │   ├── [listingId].tsx
│   │   ├── create.tsx
│   │   ├── mine.tsx
│   │   └── [listingId]/edit.tsx
│   ├── orders/
│   │   ├── index.tsx
│   │   └── [orderId].tsx
│   ├── notifications/index.tsx
│   ├── ai/index.tsx
│   ├── analytics/index.tsx
│   ├── profile/index.tsx
│   ├── profile/edit.tsx
│   ├── settings/index.tsx
│   ├── settings/language.tsx
│   ├── settings/notifications.tsx
│   ├── subscription/index.tsx
│   └── help/index.tsx
├── (admin)/
│   ├── _layout.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── users.tsx
│   │   ├── marketplace.tsx
│   │   ├── orders.tsx
│   │   └── more.tsx
│   ├── users/[userId].tsx
│   ├── farms/index.tsx
│   ├── farms/[farmId].tsx
│   ├── crops/index.tsx
│   ├── crops/[cropId].tsx
│   ├── market-prices/index.tsx
│   ├── market-prices/sync-logs.tsx
│   ├── disease-reports/index.tsx
│   ├── notifications/index.tsx
│   ├── subscriptions/index.tsx
│   ├── payments/index.tsx
│   ├── support/index.tsx
│   ├── support/[ticketId].tsx
│   ├── analytics/index.tsx
│   ├── reports/index.tsx
│   ├── audit-logs/index.tsx
│   ├── settings/index.tsx
│   ├── security/index.tsx
│   ├── ai-models/index.tsx
│   ├── cms/index.tsx
│   └── super-admin/index.tsx
└── modal/
    ├── filters.tsx
    ├── city-picker.tsx
    ├── crop-picker.tsx
    ├── image-viewer.tsx
    ├── confirm.tsx
    └── sync-details.tsx
```

## 3. Bootstrap route

### `index.tsx`

Responsibilities:

- Keep the native splash screen visible.
- Initialize fonts, translations, theme, SQLite migrations, network monitoring,
  secure session, and notification handlers.
- Resolve the role through a server call when online.
- Route to `(public)`, `(app)`, or `(admin)`.
- Hide the splash screen only when the first usable route is ready.

States:

- Initializing.
- Requires database migration.
- Authenticated online.
- Authenticated with cached offline session.
- Unauthenticated.
- Mandatory update or maintenance mode.

## 4. Public screens

### Welcome

Content:

- AgriSmart brand.
- Short value statement.
- Primary “Create account” action.
- Secondary “Sign in” action.
- Language switch.
- Optional three-page feature carousel.

Acceptance:

- No permission prompts.
- Works entirely offline.
- Urdu/RTL is immediately available.

### Login

Fields:

- Email.
- Password.

Actions:

- Sign in.
- Request one-time code.
- Forgot password.
- Create account.

Behavior:

- Password visibility toggle.
- Email keyboard and autocomplete hints.
- Disable duplicate submissions.
- Map `401`, validation, rate-limit, offline, and server errors separately.
- Save tokens only after the complete response is validated.

### Signup

Fields:

- Name.
- Email.
- Password.
- Confirm password.
- Role: farmer or buyer.
- Terms/privacy acceptance.

After success:

- Persist only the pending verification email.
- Navigate to OTP verification.

### Verify OTP

- Six separate visual cells backed by one accessible input.
- Numeric keyboard.
- OS OTP autofill when available.
- Paste support.
- Expiration countdown.
- Resend with cooldown.
- Clear error after user changes the code.
- On success, store session securely and route by role.

### Forgot/reset password

- Email submission.
- Neutral response that does not reveal account existence.
- Reset screen with email, six-digit code, new password, and confirmation.
- Expired/attempt-limit handling.

### Privacy and terms

- Bundled offline version.
- Version/date displayed.
- Open canonical web version.
- Screen-reader-friendly headings.
- Required acceptance record during signup.

## 5. Farmer/buyer tab shell

Recommended five tabs:

1. Home.
2. Farms.
3. Scan.
4. Market.
5. More.

The center Scan tab may use a visually prominent action but must remain a
normal accessible tab item with text.

Badges:

- Notifications badge appears on More or a header bell.
- Pending sync badge appears on More and affected resources.
- Seller pending-order count may appear on Market or More.

## 6. Farmer/buyer screen specifications

### Home dashboard

Sections:

- Greeting, location, and notification button.
- Offline/stale banner.
- Current weather card.
- Crop health summary.
- Risk level.
- Farm and crop totals.
- Quick actions.
- Recent activity.
- Recent orders.
- Five-day forecast.
- My farms horizontal list.
- Top AMIS prices.

Interactions:

- Pull to refresh all visible queries.
- Tap any card to open its detail module.
- Long stale data shows last-synchronized time.
- No location permission request until the weather card is used or onboarding
  explicitly asks with context.

### Farms list

- Search by farm name locally.
- Cards show name, area, soil, irrigation, crop count, and sync state.
- Floating “Add farm” action.
- Pull to refresh.
- Empty state with explanation and action.
- Swipe actions are optional; destructive actions also need a visible menu.

### Add/edit farm

Fields:

- Name.
- Area.
- Soil type.
- Irrigation type.
- Address.
- Optional current location/map pin.

Rules:

- Accept localized decimal input.
- Display the chosen unit while sending `area_acres` expected by the backend.
- Validate coordinates.
- Save draft locally.
- Show “Queued for sync” when saved offline.

### Farm detail

- Farm summary.
- Coordinates/map preview.
- Associated crops.
- Add crop.
- Edit.
- Delete.
- Last synchronized timestamp.

Backend note: the current farm detail endpoint returns only the farm; associated
crops are loaded through `/crops?farmId=`.

### Crops list

- Filter by farm.
- Filter by good/moderate/poor health.
- Search name/variety locally.
- Cards show crop, variety, farm, dates, and health badge.
- Add, edit, delete, and open detail.

### Crop detail

- Crop/farm identity.
- Health.
- Sowing and expected harvest dates.
- Notes.
- Growth-duration indicator calculated locally.
- Scan this crop.
- Edit/delete.
- Related scan history when backend support is added.

### Scan capture

States:

- Permission rationale.
- Camera permission denied with settings link.
- Live camera.
- Gallery picker.
- Image preview.
- Compression/preparation.
- Uploading.
- AI analysis.
- Result.
- Provider unavailable.
- Offline queue.

Controls:

- Capture.
- Retake.
- Choose from gallery.
- Flash control where supported.
- Link to crop.

### Scan result

- Crop.
- Disease.
- Confidence.
- Severity.
- Symptoms.
- Treatment.
- Prevention.
- Organic recommendations when present.
- Chemical recommendations when present.
- Safety disclaimer.
- Save to crop.
- Share report.
- Scan again.

### Weather

- Current location or city selection.
- Current conditions.
- Feels-like temperature.
- Humidity, pressure, wind, clouds, sunrise, and sunset.
- Hourly strip.
- Five-day forecast.
- Refresh and last-updated time.
- Metric/imperial display conversion.
- Cached offline view.

### Market tab

Top-level segments:

- Marketplace.
- AMIS prices.
- My listings.

Marketplace:

- Search field.
- Category chips.
- Filter sheet for min/max price and location.
- Paginated list.
- Listing card with seller, price, unit, quantity, and image.

### Listing detail

- Image gallery.
- Title/category.
- Price and available quantity.
- Seller and location.
- Description.
- Quantity stepper/input.
- Shipping address.
- Order-total preview.
- Place-order action.
- Share deep link.

Do not allow a user to order their own listing.

### Create/edit listing

- Title.
- Category.
- Description.
- Price per unit.
- Unit.
- Quantity.
- Location.
- Up to eight images.
- Active state for edit.
- Draft and offline support.

Backend gap: file upload/object storage is required; the current API accepts
image URLs only.

### Orders

Segments:

- Buying.
- Selling.

Order card:

- Listing.
- Quantity/unit.
- Total.
- Status.
- Created time.
- Next permitted action.

Detail:

- Status timeline.
- Shipping address.
- Buyer/seller summary.
- Confirm, ship, deliver, or cancel based on backend rules.
- Refresh after every state change.

### Notifications

- Unread/all filter.
- Type icon.
- Title, body, and relative time.
- Mark read on open.
- Mark all read.
- Pull to refresh.
- Deep link to related order, market, weather, or system destination.

### AI advisor

- Conversation list.
- Suggested prompts.
- Multiline input.
- Send/cancel.
- Retry failed message.
- Clear local conversation.
- Voice input/output only when explicitly enabled and supported.
- Backend AI endpoint only.

### Analytics

- City and crop selectors.
- 30-day price trend.
- Five-day weather trend.
- Crop-health distribution.
- Accessible chart summaries as text/tables.

### Profile

- Avatar.
- Name.
- Email read-only.
- Phone.
- Language.
- State.
- District.
- Village.
- Role.
- Email verification.
- Edit and sign out.

### Settings

Groups:

- Appearance: light, dark, system.
- Language: English, Urdu.
- Units: metric, imperial.
- Notifications: status and categories.
- Voice assistant.
- Offline storage and pending sync.
- Security: biometric app unlock, active sessions when backend supports it.
- Data/privacy: cache clear, account deletion request, privacy policy.
- About: version, build, licenses, support.

### Subscription

- Current plan.
- Plan benefits.
- Upgrade CTA.
- Restore purchase only if app-store billing is implemented.
- Manage subscription deep link when applicable.

### Help

- Searchable FAQs.
- Contact support.
- Create support ticket when backend endpoint is available.
- Copy diagnostic request/build information with user approval.

## 7. Admin navigation

Recommended five tabs:

1. Overview.
2. Users.
3. Marketplace.
4. Orders.
5. More.

The More screen links to farms, crops, market prices, subscriptions, support,
audit logs, analytics, settings, security, AI models, CMS, reports, and
super-admin tools according to role.

## 8. Admin screen specifications

### Overview

- Platform totals.
- Revenue from delivered orders.
- Active subscriptions.
- Disease-notification proxy.
- Recent users.
- Recent orders.
- Seven-day registrations.
- Clearly label approximate/mock metrics until backend calculation is real.

### Users

- Search.
- Role filter.
- Verification filter.
- Infinite/paginated list.
- Detail.
- Delete with typed or explicit confirmation.
- Never expose password hashes or tokens.

### Farms and crops

- Search and paginate all records.
- Display owner identity.
- Detail.
- Delete with audit confirmation.

### Marketplace

- Search.
- Category/status filters.
- Toggle active state.
- Delete listing.
- Show moderation action result.

### Orders

- Search/status filter.
- Detail.
- Update to only database-supported states.
- Confirm consequential actions.

### Market prices

- Search/filter snapshots.
- Delete record.
- Manual sync.
- Sync progress/result.
- Sync log list/detail.

### Remaining admin modules

- Use read-only lists for current APIs.
- Do not show edit controls until corresponding backend endpoints exist.
- Clearly distinguish unavailable actions from permission-denied actions.

## 9. Deep-link map

Recommended scheme: `agrismart://`

| Event | Route |
| --- | --- |
| Order created | `/orders/:orderId?role=seller` |
| Order status changed | `/orders/:orderId` |
| Disease scan ready | `/scan/result?id=:scanId` |
| Weather alert | `/weather?alert=:alertId` |
| Market alert | `/prices?crop=:crop&city=:city` |
| Listing shared | `/marketplace/:listingId` |
| Support reply | `/admin/support/:ticketId` or user help ticket |
| Admin moderation event | Relevant `(admin)` record route |

Every deep link must:

- Validate authentication and role.
- Validate identifiers.
- Fall back to a safe destination when the record is unavailable.
- Avoid exposing sensitive data in the URL.

## 10. Navigation acceptance criteria

- Every documented route resolves.
- Invalid routes show a recoverable not-found screen.
- Deep links work from killed, backgrounded, and foreground states.
- Authenticated users cannot enter the wrong role group.
- Logout clears navigation history.
- Back gestures never reveal a protected screen after logout.
- Tab state is retained where appropriate.
- Screen titles and back labels are localized.
- Android back exits only from the root tab and never accidentally discards a
  form.
- All tabs, headers, and modal dismiss actions are screen-reader accessible.

