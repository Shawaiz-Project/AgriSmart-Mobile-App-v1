// Browser builds use the API and AsyncStorage caches. SQLite is a native-only
// offline cache; loading Expo SQLite on web starts its WASM worker, which is not
// needed here and can be served as a classic script by Metro in development.
export function migrate() {}

export function db() {
  return null;
}
