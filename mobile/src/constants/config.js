import { Platform } from 'react-native';

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
export const API_BASE = Platform.OS === 'android' ? ENV_API_URL.replace('localhost', '10.0.2.2') : ENV_API_URL;
export const APP_ENV = process.env.EXPO_PUBLIC_APP_ENV || 'development';
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL || 'support@agrismart.app';
export const DEFAULT_TIMEOUT_MS = 15000;
export const OTP_LENGTH = 6;
