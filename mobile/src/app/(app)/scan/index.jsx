import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Image, Alert, ScrollView } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from '@/components/ui/Button';
import { AiApi } from '@/api/endpoints';
import { AppHeader } from '@/components/ui/AppHeader';
import { PriceMarquee } from '@/components/ui/PriceMarquee';

export default function DiseaseScanner() {
  const { colors, typography, spacing, shadows } = useTheme();
  const [imageUri, setImageUri] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please grant camera access.');
      return;
    }

    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!res.canceled) {
      setImageUri(res.assets[0].uri);
      setResult(null); // Clear previous result
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please grant gallery access.');
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!res.canceled) {
      setImageUri(res.assets[0].uri);
      setResult(null); // Clear previous result
    }
  };

  const analyzeImage = async () => {
    if (!imageUri) return;
    
    try {
      setLoading(true);
      const res = await AiApi.scan(imageUri);
      const data = res.data?.data || res.data || {};
      setResult({
        ...data,
        symptoms: Array.isArray(data.symptoms) ? data.symptoms : [],
        treatment: Array.isArray(data.treatment) ? data.treatment : [],
        prevention: Array.isArray(data.prevention) ? data.prevention : [],
      });
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to analyze image');
    } finally {
      setLoading(false);
    }
  };

  const cancelScan = () => {
    setImageUri(null);
    setResult(null);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <AppHeader />
      <PriceMarquee />

      <View style={[styles.subHeader, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16, fontWeight: 'bold' }]}>Crop Disease Scan</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Top Image Section Card */}
        <View style={[styles.imageCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
          <View style={styles.imageContainer}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="contain" accessibilityLabel="Selected crop photo" />
            ) : (
              <View style={[styles.placeholder, { backgroundColor: '#1E2D24' }]}>
                <MaterialCommunityIcons name="image-plus" size={48} color="#4CAF50" style={{ opacity: 0.5 }} />
                <Text style={[typography.body, { color: colors.text.secondary, marginTop: 12 }]}>No photo selected</Text>
              </View>
            )}
          </View>
          
          <View style={styles.photoActionRow}>
            <TouchableOpacity style={[styles.outlineBtn, { borderColor: colors.border }]} onPress={takePhoto}>
              <MaterialCommunityIcons name="camera-outline" size={20} color={colors.text.primary} />
              <Text style={[typography.label, { color: colors.text.primary, marginLeft: 8 }]}>Use camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.outlineBtn, { borderColor: colors.border }]} onPress={pickImage}>
              <MaterialCommunityIcons name="upload" size={20} color={colors.text.primary} />
              <Text style={[typography.label, { color: colors.text.primary, marginLeft: 8 }]}>Choose photo</Text>
            </TouchableOpacity>
          </View>

          {imageUri && !result && (
            <View style={styles.analyzeRow}>
              <TouchableOpacity 
                style={[styles.primaryBtn, { backgroundColor: '#4CAF50', opacity: loading ? 0.7 : 1 }]} 
                onPress={analyzeImage}
                disabled={loading}
              >
                <Text style={[typography.label, { color: '#FFF' }]}>{loading ? 'Analyzing...' : 'Analyze'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.textBtn} onPress={cancelScan} disabled={loading}>
                <MaterialCommunityIcons name="close" size={20} color={colors.text.primary} />
                <Text style={[typography.label, { color: colors.text.primary, marginLeft: 4 }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Result Card */}
        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            
            <View style={styles.resultHeader}>
              <Text style={[typography.title, { color: colors.text.primary, flex: 1 }]}>{result.disease}</Text>
              <View style={styles.severityBadge}>
                <MaterialCommunityIcons name="alert-outline" size={14} color="#FF9800" />
                <Text style={[typography.caption, { color: '#FF9800', marginLeft: 4, fontWeight: 'bold' }]}>{result.severity}</Text>
              </View>
            </View>
            <Text style={[typography.caption, { color: colors.text.secondary, marginBottom: 24 }]}>Confidence: {result.confidence}%</Text>

            {result.symptoms && result.symptoms.length > 0 && (
              <>
                <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 12, fontSize: 18 }]}>Symptoms</Text>
                {result.symptoms.map((item, idx) => (
                  <View key={`sym-${idx}`} style={styles.listItem}>
                    <View style={[styles.bullet, { backgroundColor: colors.text.secondary }]} />
                    <Text style={[typography.body, { color: colors.text.primary, flex: 1, lineHeight: 22, fontSize: 15 }]}>{item}</Text>
                  </View>
                ))}
              </>
            )}

            {result.treatment && result.treatment.length > 0 && (
              <>
                <Text style={[typography.h2, { color: colors.text.primary, marginTop: 16, marginBottom: 12, fontSize: 18 }]}>Treatment</Text>
                {result.treatment.map((item, idx) => (
                  <View key={`trt-${idx}`} style={styles.listItem}>
                    <View style={[styles.bullet, { backgroundColor: colors.text.secondary }]} />
                    <Text style={[typography.body, { color: colors.text.primary, flex: 1, lineHeight: 22, fontSize: 15 }]}>{item}</Text>
                  </View>
                ))}
              </>
            )}

            {result.prevention && result.prevention.length > 0 && (
              <>
                <Text style={[typography.h2, { color: colors.text.primary, marginTop: 16, marginBottom: 12, fontSize: 18 }]}>Prevention</Text>
                {result.prevention.map((item, idx) => (
                  <View key={`prv-${idx}`} style={styles.listItem}>
                    <View style={[styles.bullet, { backgroundColor: colors.text.secondary }]} />
                    <Text style={[typography.body, { color: colors.text.primary, flex: 1, lineHeight: 22, fontSize: 15 }]}>{item}</Text>
                  </View>
                ))}
              </>
            )}

          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 4,
    marginLeft: -4,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  imageCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  imageContainer: {
    aspectRatio: 16/9,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  analyzeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    gap: 16,
  },
  primaryBtn: {
    paddingHorizontal: 32,
    paddingVertical: 10,
    borderRadius: 20,
  },
  textBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  resultCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    marginRight: 12,
  },
});
