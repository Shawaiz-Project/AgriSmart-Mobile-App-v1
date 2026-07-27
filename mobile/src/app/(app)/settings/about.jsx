import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Image } from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

export default function About() {
  const { colors, typography, shadows } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16 }]}>About AgriSmart</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        <View style={styles.logoContainer}>
          <View style={[styles.logoBox, { backgroundColor: colors.brand.primaryLight }]}>
            <MaterialCommunityIcons name="leaf" size={64} color={colors.brand.primary} />
          </View>
          <Text style={[typography.display, { color: colors.text.primary, marginTop: 16, fontWeight: 'bold' }]}>AgriSmart</Text>
          <Text style={[typography.body, { color: colors.text.secondary, marginTop: 4 }]}>Version 1.0.0</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
          <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 12 }]}>Our Mission</Text>
          <Text style={[typography.body, { color: colors.text.secondary, lineHeight: 24 }]}>
            AgriSmart is dedicated to empowering farmers with cutting-edge technology. Our goal is to increase crop yields, reduce disease impact, and ensure fair market prices for agricultural communities.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm, marginTop: 16 }]}>
          <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 12 }]}>Features</Text>
          <View style={styles.featureItem}>
            <MaterialCommunityIcons name="robot" size={20} color={colors.brand.primary} />
            <Text style={[typography.body, { color: colors.text.primary, marginLeft: 12, flex: 1 }]}>AI-powered crop disease detection</Text>
          </View>
          <View style={styles.featureItem}>
            <MaterialCommunityIcons name="storefront" size={20} color={colors.brand.primary} />
            <Text style={[typography.body, { color: colors.text.primary, marginLeft: 12, flex: 1 }]}>Real-time AMIS market prices</Text>
          </View>
          <View style={styles.featureItem}>
            <MaterialCommunityIcons name="weather-partly-cloudy" size={20} color={colors.brand.primary} />
            <Text style={[typography.body, { color: colors.text.primary, marginLeft: 12, flex: 1 }]}>Location-based weather forecasting</Text>
          </View>
        </View>

        <Text style={[typography.caption, { color: colors.text.secondary, textAlign: 'center', marginTop: 40 }]}>
          © 2026 AgriSmart Inc. All rights reserved.
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4, marginLeft: -4 },
  content: { padding: 20, paddingBottom: 40 },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  logoBox: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  }
});
