// Keep Expo's platform-aware resolver intact. `client.web.js` prevents the
// native Expo SQLite worker from being included in browser bundles.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Disable package exports to force Metro to use the CommonJS entry point for packages like zustand
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
