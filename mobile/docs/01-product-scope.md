# 01 — Product Scope

## 1. Objective

Build a production-quality AgriSmart Android and iOS application that delivers
the complete functional scope of the existing farmer/buyer frontend and
administration dashboard while using native mobile capabilities where they add
value.

The mobile application must not be a WebView wrapper. It must use React Native
components, native navigation, native permissions, secure device storage,
camera/location APIs, push notifications, and platform-appropriate interaction
patterns.

## 2. Product audiences

### Farmer

A farmer uses the app to:

- Register and verify an account.
- Maintain profile and location.
- Add and manage farms.
- Add and manage crops.
- Monitor crop health.
- Scan crop images for possible disease.
- View weather and risk indicators.
- Check AMIS market prices and trends.
- Create marketplace listings.
- Receive and process orders as a seller.
- Buy products from other sellers.
- Receive alerts and order notifications.
- Use the AI agricultural advisor.
- Work with intermittent connectivity.

### Buyer

A buyer uses the app to:

- Register and verify an account.
- Browse and search marketplace listings.
- View listing and seller details.
- Place and track orders.
- Cancel eligible pending orders.
- View AMIS prices, weather, analytics, and advice.
- Receive order notifications.
- Maintain profile and preferences.

### Administrator

Administrative roles use a separate in-app route group to:

- View the platform dashboard.
- Search and manage users.
- Inspect farmers, buyers, and role groups.
- Review farms and crops.
- Moderate listings.
- Review and update orders.
- Review and synchronize AMIS price data.
- View notifications, subscriptions, support tickets, audit logs, and system
  settings.
- Access role-appropriate admin modules.

The backend remains the final authorization authority for every admin request.

## 3. Platforms

### Required

- Android phones.
- iPhones.

### Recommended

- Android tablets and iPads with adaptive layouts.
- Limited web support through Expo Router only where it does not compromise the
  native implementation.

### Not a first-release target

- macOS.
- Windows.
- Apple TV or Android TV.
- Wearables.
- Feature phones.

## 4. Product principles

### Farmer-first

- Use plain language.
- Minimize typing.
- Keep primary actions reachable with one hand.
- Make weak-network states explicit.
- Prefer recognizable icons plus labels.
- Never rely on color alone.

### Offline-aware

- The app must launch without a network connection after the first successful
  authenticated use.
- Previously synchronized farms, crops, weather, prices, listings, orders, and
  notifications must remain readable.
- Supported offline changes must be queued and visibly marked.
- The app must never imply that a queued mutation has reached the server.

### Secure by default

- Store tokens only in secure device storage.
- Keep API/provider secrets on the backend.
- Use HTTPS in every non-local environment.
- Request permissions only when the user invokes the related feature.
- Redact sensitive values from logs and crash reports.

### Localized and inclusive

- English and Urdu are required.
- Urdu must render in RTL.
- Accessibility labels, dynamic text, contrast, focus order, reduced motion,
  and screen-reader behavior are release requirements.

## 5. Feature parity matrix

| Capability | Web today | Mobile target | Release |
| --- | --- | --- | --- |
| Email/password authentication | Implemented | Native forms and secure token storage | Required |
| OTP registration/login/reset | Implemented | Native OTP keyboard/autofill | Required |
| Farmer/buyer roles | Implemented | Role-aware app shell | Required |
| Admin roles | Implemented | Role-aware admin shell | Required |
| Dashboard | Implemented | Native cards, refresh, cached data | Required |
| Farm CRUD | Implemented | Full native CRUD | Required |
| Crop CRUD | Implemented | Full native CRUD | Required |
| Crop health filters | Implemented | Native filter sheet/chips | Required |
| Weather | Implemented | Location permission, search, cached forecast | Required |
| AMIS latest prices | Implemented | Native price lists and filters | Required |
| AMIS trends | Implemented | Native charts | Required |
| Marketplace browsing | Implemented | Search, filters, listing detail | Required |
| Listing creation | Implemented | Native form and image workflow | Required |
| Orders | Implemented | Buyer/seller tabs and status actions | Required |
| Stored notifications | Implemented | Notification inbox | Required |
| SSE notifications | Implemented | Foreground live updates | Recommended |
| Push notifications | Backend gap | Native remote notifications | Required |
| AI advisor | Implemented through backend | Native chat | Required |
| Direct client Gemini chat | Unsafe prototype | Must not be ported | Excluded |
| Disease scanner | Implemented, not persisted | Native camera/gallery and history | Required |
| Analytics | Implemented | Native charts | Required |
| Profile | Implemented | Native profile editor | Required |
| Settings | Implemented | Native settings and permissions | Required |
| English/Urdu | Implemented | Complete native parity | Required |
| Dark/system theme | Implemented | Native parity | Required |
| PWA caching | Web-specific | SQLite/query persistence/outbox | Replaced |
| Subscription UI | Presentation only | Native plan display | Required |
| Live subscription purchase | Not implemented | Store/payment decision required | Backend gap |
| Admin generic modules | Placeholder | Proper mobile views when API is ready | Phased |

## 6. Public and unauthenticated mobile scope

The native app should not reproduce every long marketing page as a full native
screen. Mobile acquisition content remains better suited to the public website.

Required unauthenticated screens:

- Splash and initialization.
- Welcome/onboarding.
- Login.
- Signup.
- OTP verification.
- Forgot password.
- Reset password.
- Privacy policy.
- Terms and conditions.
- Help/contact entry.

Optional:

- Condensed feature tour.
- Pricing preview.
- Public AMIS price preview.
- Deep-linked public marketplace listing.

Long-form About, Guides, and public marketing content can open the canonical
website in an in-app browser. Legal content should be bundled for offline access
and refreshed from a versioned backend/CMS source when available.

## 7. Authenticated farmer/buyer scope

Required modules:

1. Home dashboard.
2. Farms.
3. Crops.
4. Disease scanner.
5. Weather.
6. AMIS prices and analytics.
7. Marketplace.
8. Orders.
9. Notifications.
10. AI advisor.
11. Profile.
12. Settings.
13. Subscription.
14. Help and support.

## 8. Administrative mobile scope

Required for admin parity:

- Admin login and session restoration.
- Dashboard metrics.
- User search and role filters.
- Farm and crop review.
- Listing moderation.
- Order review and status update.
- Market-price records, manual sync, and sync logs.
- Notification, subscription, support-ticket, and audit-log lists.

Phased until backend modules are complete:

- AI model configuration.
- CMS editing.
- Report generation.
- Security policy editing.
- System settings editing.
- Super-admin role management.
- Complete payments and revenue workflows.

## 9. Explicit exclusions

Do not:

- Embed the existing React website in a WebView as the primary experience.
- place Gemini, OpenAI, OpenWeather, SMTP, database, or AMIS credentials in the
  mobile app.
- store JWTs in AsyncStorage or plain SQLite.
- treat Expo environment variables as secret storage.
- allow admin access based only on local role state.
- invent offline success for operations that have not synchronized.
- duplicate backend business rules in a way that can diverge from the server.
- ship mock admin metrics as factual production metrics without labels.

## 10. Success metrics

Product metrics:

- Authentication completion rate.
- Time from install to first farm creation.
- Weekly active farmers.
- Farms and crops created per active farmer.
- Crop scans completed.
- Marketplace search-to-order conversion.
- Seller order-response time.
- Push-notification opt-in rate.
- Successful offline-sync rate.
- Urdu adoption and RTL defect rate.

Quality metrics:

- Crash-free sessions.
- Cold-start time by device class.
- API error rate.
- Offline outbox failure/retry rate.
- Push delivery/open rate.
- Accessibility test pass rate.
- Android ANR rate.
- iOS hang rate.

No analytics event may include access tokens, passwords, OTP values, exact
unnecessary coordinates, private message bodies, or uploaded crop images.

