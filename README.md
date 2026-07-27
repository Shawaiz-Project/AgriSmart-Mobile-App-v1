# AgriSmart Full Stack

This package contains the AgriSmart Expo Router mobile app and Express/PostgreSQL API with marketplace ordering, AMIS prices, subscriptions, protected uploads, and an administrator console.

- `mobile/` — Expo React Native app written in JavaScript/JSX using Expo Router, TanStack Query, Expo SQLite, SecureStore, and Zustand.
- `backend/` — Express + PostgreSQL API for auth, farms, crops, marketplace, orders, notifications, subscriptions, AI scan stubs, weather, and admin.

## Quick start

### Backend

```bash
cd backend
cp .env.example .env
# Set DATABASE_URL, JWT_SECRET, and service keys in .env. Do not commit this file.
# Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD before running the seed script.
npm install
npm run migrate
npm run seed
npm run dev
```

### Mobile

```bash
cd mobile
cp .env.example .env
npm install
npx expo start
```

## Administrator setup

The seed script creates or updates the super-admin specified by `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. The requested local default is `231980079@gift.edu.pk`; set its password in your uncommitted `backend/.env` before `npm run seed`.

## Key API areas

- `/api/v1/marketplace` — listings, protected image upload, seller data, reports, similar listings.
- `/api/v1/orders` — transactional inventory reservation, canonical status transitions, timeline, notifications.
- `/api/v1/market-prices` — reviewed price list, entitlement-controlled AMIS dashboard/comparisons/export.
- `/api/v1/subscriptions` — quotes, manual payment proof, history, entitlement data.
- `/api/v1/users/me` and `/api/v1/users/me/avatar` — authenticated profile and avatar update.
- `/api/v1/admin` — permission-gated moderation, imports, payments, plans, audit records, and settings.
