import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { migrate } from '@/db/client';

const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 60_000 }, mutations: { retry: 0 } },
});
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'AGRISMART_QUERY_CACHE' });

export function AppProviders({ children }) {
  useEffect(() => {
    migrate();
    const net = NetInfo.addEventListener((state) => onlineManager.setOnline(Boolean(state.isConnected)));
    const app = AppState.addEventListener('change', (status) => focusManager.setFocused(status === 'active'));
    return () => { net(); app.remove(); };
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={client} persistOptions={{ persister }}>
          <ThemeProvider>{children}</ThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
