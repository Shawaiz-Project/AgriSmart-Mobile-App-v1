import 'react-native-gesture-handler';
import '@/i18n';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { AppProviders } from '@/providers/AppProviders';
import { useAuthStore } from '@/store/auth';
// Let Expo manage the native splash screen. Holding it manually can leave a
// transparent overlay above the app after an SDK upgrade, blocking web render
// and Android text-input focus.
function RootNav() { const bootstrap = useAuthStore(s => s.bootstrap); useEffect(() => { bootstrap(); }, [bootstrap]); return <Stack screenOptions={{ headerShown: false }}/>; }

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Keep the browser console useful during development without leaving users
    // on an unexplained blank screen.
    console.error('AgriSmart startup error:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const message = this.state.error?.message || 'An unexpected startup error occurred.';
    return (
      <View style={{ flex: 1, backgroundColor: '#F7FAF8', padding: 24, justifyContent: 'center' }}>
        <ScrollView contentContainerStyle={{ gap: 14 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1B5E20' }}>AgriSmart could not start</Text>
          <Text style={{ color: '#40554A', fontSize: 16, lineHeight: 23 }}>The app hit a startup error. You can retry after the development server reloads.</Text>
          <Text selectable style={{ color: '#9B1C1C', fontSize: 13, lineHeight: 20 }}>{message}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => this.setState({ error: null })}
            style={{ alignSelf: 'flex-start', backgroundColor: '#1B5E20', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 10 }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Try again</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }
}

export default function Layout() {
  return <AppErrorBoundary><AppProviders><RootNav /></AppProviders></AppErrorBoundary>;
}
