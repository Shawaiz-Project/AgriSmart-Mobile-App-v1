import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Switch } from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

const THEME_OPTIONS = [
  { key: 'system', label: 'System Default', icon: 'cellphone-cog', description: 'Follow your device settings' },
  { key: 'light', label: 'Light Mode', icon: 'white-balance-sunny', description: 'Always use light theme' },
  { key: 'dark', label: 'Dark Mode', icon: 'moon-waning-crescent', description: 'Always use dark theme' },
];

export default function Settings() {
  const { colors, typography, shadows, themePreference, setTheme, isDark } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16 }]}>Settings</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* Appearance */}
        <Text style={[typography.caption, { color: colors.text.secondary, marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 1 }]}>Appearance</Text>
        <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
          {THEME_OPTIONS.map((opt, idx) => {
            const isActive = themePreference === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.themeRow,
                  idx < THEME_OPTIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }
                ]}
                onPress={() => setTheme(opt.key)}
                activeOpacity={0.7}
              >
                <View style={[styles.iconBox, { backgroundColor: isActive ? colors.brand.primary + '18' : colors.surface.background }]}>
                  <MaterialCommunityIcons name={opt.icon} size={22} color={isActive ? colors.brand.primary : colors.text.secondary} />
                </View>
                <View style={styles.themeInfo}>
                  <Text style={[typography.body, { color: colors.text.primary, fontWeight: isActive ? '600' : '400' }]}>{opt.label}</Text>
                  <Text style={[typography.caption, { color: colors.text.secondary }]}>{opt.description}</Text>
                </View>
                <View style={[styles.radio, { borderColor: isActive ? colors.brand.primary : colors.border }]}>
                  {isActive && <View style={[styles.radioInner, { backgroundColor: colors.brand.primary }]} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Notifications */}
        <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 28, marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 1 }]}>Notifications</Text>
        <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
          <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface.background }]}>
              <MaterialCommunityIcons name="bell-outline" size={22} color={colors.text.primary} />
            </View>
            <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>Push Notifications</Text>
            <Switch
              trackColor={{ false: colors.border, true: colors.brand.primary + '80' }}
              thumbColor={colors.brand.primary}
              value={true}
            />
          </View>
          <View style={styles.settingRow}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface.background }]}>
              <MaterialCommunityIcons name="email-outline" size={22} color={colors.text.primary} />
            </View>
            <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>Email Notifications</Text>
            <Switch
              trackColor={{ false: colors.border, true: colors.brand.primary + '80' }}
              thumbColor={colors.brand.primary}
              value={true}
            />
          </View>
        </View>

        {/* Data & Storage */}
        <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 28, marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 1 }]}>Data & Storage</Text>
        <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
          <TouchableOpacity style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface.background }]}>
              <MaterialCommunityIcons name="database-outline" size={22} color={colors.text.primary} />
            </View>
            <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>Clear Cache</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingRow}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface.background }]}>
              <MaterialCommunityIcons name="translate" size={22} color={colors.text.primary} />
            </View>
            <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>Language</Text>
            <Text style={[typography.caption, { color: colors.text.secondary, marginRight: 8 }]}>English</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        {/* More */}
        <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 28, marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 1 }]}>More</Text>
        <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
          <TouchableOpacity style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]} onPress={() => router.push('/(app)/settings/support')}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface.background }]}>
              <MaterialCommunityIcons name="help-circle-outline" size={22} color={colors.text.primary} />
            </View>
            <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>Support & FAQ</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/(app)/settings/about')}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface.background }]}>
              <MaterialCommunityIcons name="information-outline" size={22} color={colors.text.primary} />
            </View>
            <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>About AgriSmart</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        <Text style={[typography.caption, { color: colors.text.secondary, textAlign: 'center', marginTop: 32 }]}>AgriSmart v1.0.0</Text>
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
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  themeInfo: { flex: 1, marginLeft: 12 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
});
