import React, { useState } from 'react';
import { Image, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { router } from 'expo-router';
import { useUIStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/auth';
import { API_BASE } from '@/constants/config';

const fallbackAvatar = require('../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const avatarUri = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;

export function AppHeader() {
  const { colors, typography, themePreference, setTheme } = useTheme();
  const openDrawer = useUIStore(s => s.openDrawer);
  const user = useAuthStore(s => s.user);
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = avatarUri(user?.avatar_url);

  const toggleTheme = () => {
    // Basic toggle between dark and light
    setTheme(themePreference === 'dark' ? 'light' : 'dark');
  };

  return (
    <View style={[styles.header, { backgroundColor: colors.surface.background }]}>
      <View style={styles.left}>
        <TouchableOpacity style={styles.iconBtn} onPress={openDrawer}>
          <MaterialCommunityIcons name="menu" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.logoContainer}>
          <MaterialCommunityIcons name="leaf" size={24} color={colors.brand.primary} />
          <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 4, fontWeight: 'bold' }]}>AgriSmart</Text>
        </View>
      </View>
      
      <View style={styles.right}>
        <TouchableOpacity style={[styles.iconBtn, styles.circleBtn, { borderColor: colors.border }]} onPress={toggleTheme}>
          <MaterialCommunityIcons 
            name={themePreference === 'dark' ? 'weather-sunny' : 'weather-night'} 
            size={20} 
            color={colors.text.primary} 
          />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.iconBtn, styles.circleBtn, { borderColor: colors.border }]} onPress={() => router.push('/(app)/notifications')}>
          <MaterialCommunityIcons name="bell-outline" size={20} color={colors.text.primary} />
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open profile" style={[styles.avatar, { backgroundColor: colors.brand.primary }]} onPress={() => router.push('/(app)/(tabs)/profile')}>
          {imageUri && !imageFailed
            ? <Image source={{ uri: imageUri }} onError={() => setImageFailed(true)} style={styles.avatarImage} accessibilityLabel="Your profile image" />
            : <Image source={fallbackAvatar} style={styles.avatarImage} resizeMode="cover" accessibilityLabel="Default profile image" />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 16,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    padding: 4,
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  }
});
