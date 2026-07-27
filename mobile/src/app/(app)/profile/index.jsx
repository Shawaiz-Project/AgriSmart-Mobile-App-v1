import React from 'react';
import { Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { API_BASE } from '@/constants/config';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/theme/ThemeProvider';

const fallbackImage = require('../../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;

export default function Profile() {
  const { colors } = useTheme();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  return <Screen title="Profile" subtitle="Personal information and account details">
    <Card title={user?.name || 'User'} subtitle={user?.role}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        <Image source={absolute(user?.avatar_url) ? { uri: absolute(user.avatar_url) } : fallbackImage} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surface.background }} accessibilityLabel="Profile image" />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: colors.text.primary }}>{user?.email}</Text>
          <Text style={{ color: colors.text.secondary }}>{user?.phone || 'Phone not added'}</Text>
          <Text style={{ color: colors.text.secondary }}>{user?.address || 'Address not added'}</Text>
          <Text style={{ color: colors.text.secondary }}>Email {user?.email_verified ? 'verified' : 'not verified'}</Text>
        </View>
      </View>
    </Card>
    <Button label="Edit profile" variant="secondary" onPress={() => router.push('/(app)/profile/edit')} />
    <Button label="Sign out" onPress={async () => { await logout(); router.replace('/'); }} />
  </Screen>;
}
