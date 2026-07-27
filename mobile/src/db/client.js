import { Platform } from 'react-native';

let database = null;
export function migrate() {
  if (Platform.OS === 'web') return;
  try {
    const SQLite = require('expo-sqlite');
    database = SQLite.openDatabaseSync('agrismart.db');
    database.execSync(`create table if not exists settings (key text primary key, value text not null);
      create table if not exists cached_session (id text primary key, user_json text not null, role text not null, cached_at integer not null);
      create table if not exists farms_cache (id text primary key, data_json text not null, cached_at integer not null, synced integer not null default 1);
      create table if not exists crops_cache (id text primary key, farm_id text not null, data_json text not null, cached_at integer not null, synced integer not null default 1);
      create table if not exists notifications_cache (id text primary key, data_json text not null, read integer not null default 0, cached_at integer not null);
      create table if not exists weather_cache (location_key text primary key, data_json text not null, cached_at integer not null);
      create table if not exists prices_cache (cache_key text primary key, data_json text not null, cached_at integer not null);
      create table if not exists drafts (key text primary key, form_json text not null, screen text not null, updated_at integer not null);
      create table if not exists scan_history (id text primary key, data_json text not null, created_at integer not null);
      create table if not exists outbox (id text primary key, operation text not null, entity_type text not null, entity_id text, endpoint text not null, method text not null, payload_json text, status text not null, attempts integer not null default 0, max_attempts integer not null default 5, created_at integer not null, updated_at integer not null);`);
  } catch (error) {
    console.warn('SQLite initialization skipped:', error?.message || error);
  }
}
export const db = () => database;
