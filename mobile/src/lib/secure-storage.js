import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const ACCESS = 'access_token';
const REFRESH = 'refresh_token';
const web = Platform.OS === 'web';
const get = (key) => web ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key);
const set = (key, value) => web ? AsyncStorage.setItem(key, value) : SecureStore.setItemAsync(key, value);
const del = (key) => web ? AsyncStorage.removeItem(key) : SecureStore.deleteItemAsync(key);

export const secureStore = {
  getAccessToken: () => get(ACCESS),
  setAccessToken: (value) => set(ACCESS, value),
  clearAccessToken: () => del(ACCESS),
  getRefreshToken: () => get(REFRESH),
  setRefreshToken: (value) => set(REFRESH, value),
  clearAll: () => Promise.all([del(ACCESS), del(REFRESH)]),
  get,
  set,
  del,
};
