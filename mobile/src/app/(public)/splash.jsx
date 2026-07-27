import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ImageBackground, Image } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { StatusBar } from 'expo-status-bar';

export default function Splash() {
  const { colors, typography } = useTheme();

  useEffect(() => {
    // Transition to onboarding after 2.5 seconds
    const timer = setTimeout(() => {
      router.replace('/(public)/onboarding');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ImageBackground
      source={{ uri: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1000&auto=format&fit=crop' }}
      style={styles.background}
      resizeMode="cover"
    >
      <StatusBar style="light" />
      <View style={[styles.overlay, { backgroundColor: 'rgba(255, 255, 255, 0.4)' }]} />
      
      <View style={styles.content}>
        {/* We use an icon/text combo to represent the logo in the screenshot */}
        <View style={styles.logoContainer}>
          <Text style={[styles.logoIcon, { color: colors.brand.primary }]}>🌿</Text>
          <Text style={[typography.display, { color: colors.brand.primary, marginTop: 8 }]}>AgriSmart</Text>
        </View>

        <Text style={[typography.h2, styles.tagline, { color: '#111' }]}>
          Smart farming for{'\n'}a better tomorrow
        </Text>
        <View style={[styles.divider, { backgroundColor: colors.brand.primary }]} />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    marginTop: -100,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoIcon: {
    fontSize: 64,
  },
  tagline: {
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 24,
  },
  divider: {
    width: 48,
    height: 4,
    borderRadius: 2,
  },
});
