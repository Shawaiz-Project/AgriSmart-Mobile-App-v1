import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Image } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from '@/components/ui/Button';

export default function AnalysisResults() {
  const { colors, typography, spacing, shadows } = useTheme();
  const { imageUri } = useLocalSearchParams();

  // Mock data as per Screenshot 11
  const result = {
    disease: 'Late Blight Detected',
    confidence: 'High Confidence',
    severity: 'High',
    affectedArea: '45%',
    treatment: 'Immediate',
    actions: [
      { id: 1, text: 'Apply copper-based fungicide immediately', completed: false },
      { id: 2, text: 'Remove and destroy severely infected leaves', completed: false },
      { id: 3, text: 'Adjust watering schedule to keep leaves dry', completed: false },
    ]
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16 }]}>Analysis Results</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        <View style={styles.imageContainer}>
          <Image 
            source={{ uri: imageUri || 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?q=80&w=600&auto=format&fit=crop' }} 
            style={styles.image} 
          />
          <View style={[styles.confidenceBadge, { backgroundColor: colors.semantic.error }]}>
            <MaterialCommunityIcons name="check-circle" size={16} color="#FFF" />
            <Text style={[typography.caption, { color: '#FFF', marginLeft: 4, fontWeight: '600' }]}>
              {result.confidence}
            </Text>
          </View>
        </View>

        <Text style={[typography.h1, { color: colors.text.primary, marginBottom: 24, textAlign: 'center' }]}>
          {result.disease}
        </Text>

        <View style={styles.metricsGrid}>
          <View style={[styles.metricCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.semantic.error + '15' }]}>
              <MaterialCommunityIcons name="alert-outline" size={24} color={colors.semantic.error} />
            </View>
            <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 8 }]}>Treatment</Text>
            <Text style={[typography.label, { color: colors.text.primary, marginTop: 4 }]}>{result.treatment}</Text>
          </View>
          
          <View style={[styles.metricCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.semantic.warning + '15' }]}>
              <MaterialCommunityIcons name="thermometer-high" size={24} color={colors.semantic.warning} />
            </View>
            <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 8 }]}>Severity</Text>
            <Text style={[typography.label, { color: colors.text.primary, marginTop: 4 }]}>{result.severity}</Text>
          </View>
          
          <View style={[styles.metricCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.brand.primaryLight }]}>
              <MaterialCommunityIcons name="texture-box" size={24} color={colors.brand.primary} />
            </View>
            <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 8 }]}>Affected Area</Text>
            <Text style={[typography.label, { color: colors.text.primary, marginTop: 4 }]}>{result.affectedArea}</Text>
          </View>
        </View>

        <View style={styles.actionsSection}>
          <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 16 }]}>Recommended Actions</Text>
          
          {result.actions.map(action => (
            <View key={action.id} style={[styles.actionItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
              <View style={[styles.checkbox, { borderColor: colors.text.secondary }]} />
              <Text style={[typography.body, { color: colors.text.primary, flex: 1, marginLeft: 12 }]}>
                {action.text}
              </Text>
            </View>
          ))}
        </View>

      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.surface.background, borderTopColor: colors.border }]}>
        <Button 
          label="Save to Crop Log" 
          onPress={() => {
            // Mock saving to log, then navigate to dashboard
            router.replace('/(app)/(tabs)');
          }} 
          style={{ width: '100%' }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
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
    padding: 20,
    paddingBottom: 40,
  },
  imageContainer: {
    height: 240,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 24,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  confidenceBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  metricCard: {
    width: '31%',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsSection: {
    marginBottom: 24,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
});
