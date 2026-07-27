import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

const logo = require('../../../assets/images/app-icon.png');

const items = [
  { label: 'Overview', href: '/(admin)/(tabs)', icon: 'grid-outline', match: /^\/?$/ },
  { label: 'Users', href: '/(admin)/(tabs)/users', icon: 'people-outline', match: /\/users/ },
  { label: 'Farms', href: '/(admin)/farms', icon: 'leaf-outline', match: /\/farms/ },
  { label: 'Crops', href: '/(admin)/crops', icon: 'nutrition-outline', match: /\/crops/ },
  { label: 'Marketplace', href: '/(admin)/(tabs)/marketplace', icon: 'storefront-outline', match: /\/marketplace/ },
  { label: 'Orders', href: '/(admin)/(tabs)/orders', icon: 'cube-outline', match: /\/orders/ },
  { label: 'AMIS prices', href: '/(admin)/market-prices', icon: 'trending-up-outline', match: /\/market-prices$/ },
  { label: 'AMIS import', href: '/(admin)/market-prices/import', icon: 'cloud-upload-outline', match: /\/market-prices\/import$/ },
  { label: 'Import history', href: '/(admin)/market-prices/import-history', icon: 'time-outline', match: /\/market-prices\/import-history/ },
  { label: 'Subscriptions', href: '/(admin)/subscriptions', icon: 'card-outline', match: /\/subscriptions$/ },
  { label: 'Plans', href: '/(admin)/subscriptions/plans', icon: 'pricetags-outline', match: /\/subscriptions\/plans/ },
  { label: 'Payment methods', href: '/(admin)/subscriptions/payment-methods', icon: 'cash-outline', match: /\/subscriptions\/payment-methods/ },
  { label: 'Payment approvals', href: '/(admin)/payments', icon: 'wallet-outline', match: /\/payments/ },
  { label: 'AI usage', href: '/(admin)/ai-models', icon: 'sparkles-outline', match: /\/ai-models/ },
  { label: 'Notifications', href: '/(admin)/notifications', icon: 'notifications-outline', match: /\/notifications/ },
  { label: 'Support tickets', href: '/(admin)/support', icon: 'help-circle-outline', match: /\/support/ },
  { label: 'Audit logs', href: '/(admin)/audit-logs', icon: 'shield-checkmark-outline', match: /\/audit-logs/ },
  { label: 'System settings', href: '/(admin)/settings', icon: 'settings-outline', match: /\/settings/ },
];

export function AdminShell({ children }) {
  const { width } = useWindowDimensions();
  const { colors, isDark, setTheme } = useTheme();
  const pathname = usePathname() || '/';
  const desktop = width >= 980;
  const [menuOpen, setMenuOpen] = useState(false);
  const active = [...items].reverse().find((item) => item.match.test(pathname)) || items[0];
  const navigate = (href) => {
    setMenuOpen(false);
    router.push(href);
  };
  const nav = (
    <ScrollView contentContainerStyle={styles.navContent} showsVerticalScrollIndicator={false}>
      <View style={styles.brand}>
        <View style={styles.brandMark}><Image source={logo} style={styles.brandLogo} resizeMode="contain" accessibilityLabel="AgriSmart logo" /></View>
        <Text style={styles.brandText}>AgriSmart</Text>
      </View>
      <Pressable
        onPress={() => setTheme(isDark ? 'light' : 'dark')}
        accessibilityRole="switch"
        accessibilityState={{ checked: isDark }}
        accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        style={styles.themeSwitch}
      >
        <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={17} color="#DDF1E5" />
        <Text style={styles.themeSwitchText}>{isDark ? 'Light mode' : 'Dark mode'}</Text>
      </Pressable>
      <Text style={styles.section}>ADMIN CONSOLE</Text>
      {items.map((item) => {
        const selected = active.label === item.label;
        return (
          <Pressable key={item.href} onPress={() => navigate(item.href)} accessibilityRole="button" style={[styles.navItem, selected && styles.navItemSelected]}>
            <Ionicons name={item.icon} size={17} color={selected ? '#fff' : '#B7D7C4'} />
            <Text style={[styles.navLabel, { color: selected ? '#fff' : '#B7D7C4' }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface.background }}>
      <View style={{ flex: 1, flexDirection: desktop ? 'row' : 'column' }}>
        {desktop ? (
          <View style={[styles.sidebar, { backgroundColor: isDark ? '#071A10' : '#07552D' }]}>{nav}</View>
        ) : (
          <>
            <View style={[styles.mobileBar, { backgroundColor: isDark ? '#071A10' : '#07552D' }]}>
              <Pressable onPress={() => navigate('/(admin)/(tabs)')} style={styles.mobileBrand}>
                <View style={styles.mobileLogoWrap}><Image source={logo} style={styles.mobileLogo} resizeMode="contain" accessibilityLabel="AgriSmart logo" /></View>
                <Text style={styles.brandText}>AgriSmart Admin</Text>
              </Pressable>
              <Pressable onPress={() => setMenuOpen((value) => !value)} style={styles.menuButton} accessibilityLabel="Toggle admin navigation">
                <Ionicons name={menuOpen ? 'close' : 'menu-outline'} size={25} color="#fff" />
              </Pressable>
            </View>
            {menuOpen ? <View style={[styles.mobileMenu, { backgroundColor: isDark ? '#071A10' : '#07552D' }]}>{nav}</View> : null}
          </>
        )}
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sidebar: { width: 230, backgroundColor: '#07552D', paddingHorizontal: 12 },
  navContent: { paddingBottom: 30 },
  brand: { height: 68, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9 },
  brandMark: { width: 36, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#fff' },
  brandLogo: { width: 34, height: 34 },
  brandText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: -0.2 },
  themeSwitch: { minHeight: 38, marginHorizontal: 4, marginBottom: 10, borderWidth: 1, borderColor: '#347353', borderRadius: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 9 },
  themeSwitchText: { color: '#DDF1E5', fontSize: 12, fontWeight: '800' },
  section: { color: '#78B690', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, paddingHorizontal: 10, marginBottom: 8, marginTop: 6 },
  navItem: { minHeight: 38, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, marginBottom: 2 },
  navItemSelected: { backgroundColor: '#1E7A4C' },
  navLabel: { fontSize: 12.5, fontWeight: '650' },
  mobileBar: { height: 58, backgroundColor: '#07552D', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, zIndex: 20 },
  mobileBrand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mobileLogoWrap: { width: 30, height: 30, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' },
  mobileLogo: { width: 30, height: 30 },
  menuButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  mobileMenu: { position: 'absolute', top: 58, left: 0, right: 0, maxHeight: '82%', backgroundColor: '#07552D', zIndex: 30, paddingHorizontal: 10, borderTopWidth: 1, borderTopColor: '#2D7B50' },
});
