import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from '@/components/ui/Button';
import { MarketApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';

const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;

export default function CreateListing() {
  const { colors, typography, spacing, shadows } = useTheme();
  const queryClient = useQueryClient();
  
  const [form, setForm] = useState({
    title: '',
    category: '',
    description: '',
    price: '',
    unit: 'kg',
    quantity: '',
    location: '',
    images: [],
  });
  
  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  const chooseImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== 'granted') {
      Alert.alert('Permission required', 'Allow photo access to add listing images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 0.85,
    });
    if (!result.canceled) {
      const selected = result.assets.slice(0, 5);
      const invalid = selected.find((asset) => (asset.fileSize && asset.fileSize > 6 * 1024 * 1024) || (asset.mimeType && !/^image\/(jpeg|jpg|png|webp)$/i.test(asset.mimeType)));
      if (invalid) {
        Alert.alert('Unsupported image', 'Use JPEG, PNG, or WebP images smaller than 6 MB.');
        return;
      }
      setImageUploading(true);
      try {
        const response = await MarketApi.uploadImages(selected);
        setForm((prev) => ({ ...prev, images: response.data || [] }));
      } catch (error) {
        Alert.alert('Could not upload images', error.message || 'Please try again.');
      } finally {
        setImageUploading(false);
      }
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.price || !form.category.trim() || !form.quantity) {
      Alert.alert('Error', 'Please fill in all required fields (Title, Category, Price, Quantity).');
      return;
    }

    if (!Number.isFinite(Number(form.price)) || Number(form.price) < 0 || !Number.isFinite(Number(form.quantity)) || Number(form.quantity) < 0) {
      Alert.alert('Invalid values', 'Price and available quantity must be valid positive numbers.');
      return;
    }
    try {
      setLoading(true);
      await MarketApi.create({
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category.trim(),
        price: Number(form.price),
        unit: form.unit,
        quantity: Number(form.quantity),
        location: form.location.trim() || null,
        images: form.images,
        status: 'active'
      });
      
      await queryClient.invalidateQueries({ queryKey: ['marketplace'] });
      await queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      // Browser history can keep the create route mounted after a form submit.
      // Replace it with the actual Market tab so the newly created record appears.
      router.replace('/(app)/(tabs)/market');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to create listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16 }]}>Create Listing</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          
          <TouchableOpacity onPress={chooseImages} disabled={imageUploading} style={[styles.imageUpload, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            {form.images.length ? <ScrollView horizontal contentContainerStyle={{ gap: 8 }}><View style={styles.imageRow}>{form.images.map((uri) => <Image key={uri} source={{ uri: absolute(uri) }} style={styles.previewImage} accessibilityLabel="Listing photo preview" />)}</View></ScrollView> : <MaterialCommunityIcons name="camera-plus-outline" size={40} color={colors.text.secondary} />}
            <Text style={[typography.body, { color: colors.text.secondary, marginTop: 8 }]}>{imageUploading ? 'Uploading photos…' : form.images.length ? 'Tap to replace photos' : 'Add Photos'}</Text>
            <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 4 }]}>Up to 5 JPEG, PNG, or WebP images</Text>
          </TouchableOpacity>

          <View style={styles.formGroup}>
            <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Title *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface.card, borderColor: colors.border, color: colors.text.primary }]}
              placeholder="e.g., Organic Wheat"
              placeholderTextColor={colors.text.secondary}
              value={form.title}
              onChangeText={t => setForm({ ...form, title: t })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Category *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface.card, borderColor: colors.border, color: colors.text.primary }]}
              placeholder="e.g., Grains"
              placeholderTextColor={colors.text.secondary}
              value={form.category}
              onChangeText={t => setForm({ ...form, category: t })}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Price (Rs) *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface.card, borderColor: colors.border, color: colors.text.primary }]}
                placeholder="0.00"
                keyboardType="numeric"
                placeholderTextColor={colors.text.secondary}
                value={form.price}
                onChangeText={t => setForm({ ...form, price: t })}
              />
            </View>
            <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Unit</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface.card, borderColor: colors.border, color: colors.text.primary }]}
                placeholder="kg, ton, piece"
                placeholderTextColor={colors.text.secondary}
                value={form.unit}
                onChangeText={t => setForm({ ...form, unit: t })}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Available Quantity *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface.card, borderColor: colors.border, color: colors.text.primary }]}
              placeholder="e.g., 500"
              keyboardType="numeric"
              placeholderTextColor={colors.text.secondary}
              value={form.quantity}
              onChangeText={t => setForm({ ...form, quantity: t })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Location</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface.card, borderColor: colors.border, color: colors.text.primary }]}
              placeholder="e.g., Lahore"
              placeholderTextColor={colors.text.secondary}
              value={form.location}
              onChangeText={t => setForm({ ...form, location: t })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Description</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.surface.card, borderColor: colors.border, color: colors.text.primary }]}
              placeholder="Provide details about quality, transport, etc."
              placeholderTextColor={colors.text.secondary}
              value={form.description}
              onChangeText={t => setForm({ ...form, description: t })}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <Button 
            label="Post Listing" 
            onPress={handleSubmit} 
            loading={loading || imageUploading}
            disabled={imageUploading}
            style={{ marginTop: 24, backgroundColor: colors.brand.primary }} 
          />

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4, marginLeft: -4 },
  content: { padding: 20, paddingBottom: 40 },
  imageUpload: {
    minHeight: 150,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  imageRow: { flexDirection: 'row', gap: 8 },
  previewImage: { width: 90, height: 82, borderRadius: 10 },
  formGroup: { marginBottom: 16 },
  row: { flexDirection: 'row' },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  textArea: {
    minHeight: 100,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
});
