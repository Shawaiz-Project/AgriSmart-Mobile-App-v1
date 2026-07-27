# AgriSmart Mobile — JavaScript/JSX Edition

Expo React Native application using Expo Router route groups for public,
farmer/buyer, and admin experiences.

## Source format

The mobile application is now fully converted to JavaScript and JSX:

- Route and component files use `.jsx`.
- Services, stores, configuration helpers, and utilities use `.js`.
- `app.config.js` uses CommonJS so Expo can load it directly.
- `jsconfig.json` keeps the `@/` path alias and editor autocomplete.
- TypeScript and React type packages are not required.

## Included

- Login, signup, OTP, forgot/reset password routes.
- Farmer/buyer tabs and complete documented route tree.
- Admin tabs and administration route tree.
- API client and endpoint modules.
- SecureStore-based token handling.
- SQLite cache/outbox scaffold.
- TanStack Query persistence.
- Theme tokens and i18n bootstrap.
- AgriSmart app icon, favicon, splash artwork, and screen-design reference.

## Run the backend

```bash
cd backend
cp .env.example .env
npm install
npm run migrate
npm run seed
npm run dev
```

## Run the mobile application

```bash
cd mobile
cp .env.example .env
npm install
npx expo start --clear
```

For a physical phone, set `EXPO_PUBLIC_API_URL` in `.env` to the computer's LAN
address, for example:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:4000/api/v1
```

Do not use `localhost` on a physical phone because it points to the phone itself.
The phone and development computer must be connected to the same network unless
an appropriate tunnel or hosted backend is used.

## Seed accounts

- `admin@agrismart.app / Admin@12345`
- `farmer@agrismart.app / Farmer@12345`
- `buyer@agrismart.app / Buyer@12345`

## Important

The route tree is present, but several secondary and admin screens are currently
scaffolded placeholders pending full backend/domain implementation. The project
must not be described as store-production-complete until those workflows,
backend gaps, testing, signing, and real-device checks are finished.
