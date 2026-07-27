# AgriSmart repair report

## Fixed
- Expo Router now uses `src/app`; the former empty `src/app` directory was the reason Expo displayed the template Hello World route instead of AgriSmart.
- All route files were moved into `mobile/src/app`.
- Invalid ICO favicon was replaced by a valid PNG favicon.
- `expo-image-picker` was aligned with Expo SDK 51.
- Secure token storage now uses SecureStore on Android/iOS and an AsyncStorage fallback on web.
- SQLite initialization is skipped safely on web and remains enabled on native devices.
- TanStack Query now tracks app focus and network connectivity.
- Implemented functional Dashboard, Farms, Add Farm, Crops, Add Crop, Weather, Marketplace, Orders, Notifications, AI Advisor, Crop Scanner, Profile, and More screens.
- Weather endpoint now calls OpenWeather rather than returning hard-coded data.
- AI chat now calls the selected Gemini/OpenAI provider through the backend.
- Disease image scanning now sends the uploaded image to the configured multimodal AI provider, validates the JSON response, and persists scan history.
- Added safe environment templates without distributing credentials.

## Still phased
Some secondary edit/detail/admin screens remain scaffolded. They resolve correctly, but production completion still requires UI work, push-token backend registration, marketplace object-storage uploads, payment-store integration, and complete admin CRUD APIs. These were already identified as backend gaps in the supplied project specification.
