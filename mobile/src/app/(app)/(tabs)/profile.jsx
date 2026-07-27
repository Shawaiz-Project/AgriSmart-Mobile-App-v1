import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Image } from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/theme/ThemeProvider';
import { API_BASE } from '@/constants/config';

const fallbackAvatar = require('../../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const avatarSource = (value) => value ? { uri: /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}` } : fallbackAvatar;

export default function Profile() {
  const { colors, typography, spacing, shadows } = useTheme();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.replace('/(public)/welcome');
  };

  const sections = [
    {
      title: 'Account Settings',
      items: [
        { icon: 'account-outline', label: 'Edit Profile', href: '/(app)/profile/edit' },
        { icon: 'bell-outline', label: 'Notifications', href: '/(app)/notifications' },
        { icon: 'cog-outline', label: 'Settings', href: '/(app)/settings' },
      ]
    },
    {
      title: 'AgriSmart Services',
      items: [
        { icon: 'cart-outline', label: 'My Orders', href: '/(app)/orders' },
        { icon: 'currency-usd', label: 'AMIS Prices', href: '/(app)/prices' },
        { icon: 'star-outline', label: 'Subscription', href: '/(app)/subscription' },
      ]
    },
    {
      title: 'Support & About',
      items: [
        { icon: 'help-circle-outline', label: 'Help & Support', href: '/(app)/help' },
        { icon: 'information-outline', label: 'About AgriSmart', href: '/(app)/settings/about' },
      ]
    }
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[typography.h2, { color: colors.text.primary }]}>Profile</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        {/* User Card */}
        <View style={[styles.userCard, { backgroundColor: colors.brand.primaryLight }]}>
          <Image 
            source={avatarSource(user?.avatar_url)}
            style={styles.avatar} 
          />
          <View style={styles.userInfo}>
            <Text style={[typography.h2, { color: colors.brand.primary }]} numberOfLines={1}>
              {user?.name || 'Farmer'}
            </Text>
            <Text style={[typography.body, { color: colors.text.primary, opacity: 0.8 }]}>
              {user?.email || 'farmer@agrismart.app'}
            </Text>
            <View style={styles.badgeContainer}>
              <View style={[styles.proBadge, { backgroundColor: colors.brand.primary }]}>
                <Text style={[typography.caption, { color: '#FFF', fontWeight: 'bold' }]}>PRO</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Menu Sections */}
        {sections.map((section, idx) => (
          <View key={idx} style={styles.section}>
            <Text style={[typography.caption, { color: colors.text.secondary, marginBottom: 8, marginLeft: 4 }]}>
              {section.title}
            </Text>
            <View style={[styles.menuCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
              {section.items.map((item, itemIdx) => (
                <TouchableOpacity 
                  key={itemIdx}
                  style={[
                    styles.menuItem,
                    itemIdx < section.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }
                  ]}
                  onPress={() => item.href && router.push(item.href)}
                >
                  <View style={[styles.menuIconBox, { backgroundColor: colors.surface.background }]}>
                    <MaterialCommunityIcons name={item.icon} size={22} color={colors.text.primary} />
                  </View>
                  <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>
                    {item.label}
                  </Text>
                  <MaterialCommunityIcons name="chevron-right" size={24} color={colors.text.secondary} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Button */}
        <TouchableOpacity 
          style={[styles.logoutButton, { backgroundColor: colors.surface.card, borderColor: colors.semantic.error + '40', borderWidth: 1 }]}
          onPress={handleLogout}
        >
          <MaterialCommunityIcons name="logout" size={24} color={colors.semantic.error} />
          <Text style={[typography.label, { color: colors.semantic.error, marginLeft: 12 }]}>
            Log Out
          </Text>
        </TouchableOpacity>

        <Text style={[typography.caption, { color: colors.text.secondary, textAlign: 'center', marginTop: 16, marginBottom: 24 }]}>
          AgriSmart v1.0.0
        </Text>
        
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  userCard: {
    flexDirection: 'row',
    padding: 20,
    borderRadius: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    marginRight: 16,
    borderWidth: 3,
    borderColor: '#FFF',
  },
  userInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  badgeContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  proBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  section: {
    marginBottom: 24,
  },
  menuCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
    marginTop: 8,
  },
});
