import React, { useMemo, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { UsersApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/theme/ThemeProvider';

const fallbackImage = require('../../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;

export default function EditProfile() {
  const { colors } = useTheme();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    locale: user?.locale || 'en',
  });
  const [avatar, setAvatar] = useState(null);
  const [error, setError] = useState('');
  const preview = useMemo(() => avatar?.uri || absolute(user?.avatar_url), [avatar?.uri, user?.avatar_url]);

  const mutation = useMutation({
    mutationFn: async () => {
      const name = form.name.trim();
      if (name.length < 2) throw new Error('Enter a name with at least two characters.');
      let updatedUser;
      if (avatar) {
        const payload = new FormData();
        if (typeof window !== 'undefined') {
          const file = avatar.file || await fetch(avatar.uri).then((response) => response.blob());
          payload.append('avatar', file, avatar.fileName || avatar.name || 'profile-image.jpg');
        } else {
          payload.append('avatar', { uri: avatar.uri, name: avatar.fileName || 'profile-image.jpg', type: avatar.mimeType || 'image/jpeg' });
        }
        const upload = await UsersApi.uploadAvatar(payload);
        updatedUser = upload.user;
      }
      const profile = await UsersApi.updateMe({ name, phone: form.phone.trim() || null, address: form.address.trim() || null, locale: form.locale || 'en' });
      return { ...updatedUser, ...profile.user };
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      Alert.alert('Profile updated', 'Your profile details and image were saved.');
      router.back();
    },
    onError: (saveError) => setError(saveError.message || 'Profile could not be saved.'),
  });

  const chooseAvatar = async () => {
    setError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access required', 'Allow photo access to select a JPEG, PNG, or WebP profile image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (!result.canceled) {
      const selected = result.assets[0];
      if (selected.fileSize && selected.fileSize > 4 * 1024 * 1024) {
        setError('Choose an image smaller than 4 MB.');
        return;
      }
      if (selected.mimeType && !/^image\/(jpeg|jpg|png|webp)$/i.test(selected.mimeType)) {
        setError('Choose a JPEG, PNG, or WebP image.');
        return;
      }
      setAvatar(selected);
    }
  };

  return (
    <Screen title="Edit profile" subtitle="Update the details other AgriSmart users see">
      <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border }]}> 
        <View style={styles.avatarRow}>
          <Image source={preview ? { uri: preview } : fallbackImage} style={[styles.avatar, { backgroundColor: colors.surface.background }]} resizeMode="cover" accessibilityLabel="Profile image preview" />
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={{ color: colors.text.primary, fontSize: 17, fontWeight: '900' }}>Profile image</Text>
            <Text style={{ color: colors.text.secondary }}>JPEG, PNG, or WebP up to 4 MB.</Text>
            <Button label="Choose image" variant="secondary" onPress={chooseAvatar} />
          </View>
        </View>
        <Field label="Full name" value={form.name} onChangeText={(value) => setForm((current) => ({ ...current, name: value }))} colors={colors} />
        <Field label="Email" value={user?.email || ''} colors={colors} editable={false} />
        <Field label="Phone number" value={form.phone} onChangeText={(value) => setForm((current) => ({ ...current, phone: value }))} colors={colors} keyboardType="phone-pad" />
        <Field label="Address" value={form.address} onChangeText={(value) => setForm((current) => ({ ...current, address: value }))} colors={colors} multiline />
        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.text.primary, fontSize: 12, fontWeight: '800' }}>Language</Text>
          <View style={styles.locales}>
            {[['en', 'English'], ['ur', 'Urdu']].map(([key, label]) => <Pressable key={key} onPress={() => setForm((current) => ({ ...current, locale: key }))} style={[styles.locale, { borderColor: form.locale === key ? colors.brand.primary : colors.border, backgroundColor: form.locale === key ? colors.brand.primaryLight : colors.surface.background }]}><Text style={{ color: form.locale === key ? colors.brand.primary : colors.text.secondary, fontWeight: '800' }}>{label}</Text></Pressable>)}
          </View>
        </View>
        {error ? <Text style={{ color: colors.semantic.error }}>{error}</Text> : null}
        <View style={styles.actions}>
          <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
          <Button label="Save profile" loading={mutation.isPending} onPress={() => mutation.mutate()} />
        </View>
      </View>
    </Screen>
  );
}

function Field({ label, value, onChangeText, colors, editable = true, multiline = false, keyboardType }) {
  return <View style={{ gap: 6 }}><Text style={{ color: colors.text.primary, fontSize: 12, fontWeight: '800' }}>{label}</Text><TextInput value={value} onChangeText={onChangeText} editable={editable} multiline={multiline} keyboardType={keyboardType} placeholder={label} placeholderTextColor={colors.text.secondary} style={[styles.input, multiline && styles.multiline, { color: editable ? colors.text.primary : colors.text.secondary, borderColor: colors.border, backgroundColor: editable ? colors.surface.background : colors.surface.card }]} /></View>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 13, padding: 16, gap: 13 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 9 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  locales: { flexDirection: 'row', gap: 8 },
  locale: { minHeight: 40, borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
});
