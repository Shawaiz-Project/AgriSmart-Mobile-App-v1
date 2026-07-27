import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';

export default function Onboarding() {
  const { colors, typography, spacing } = useTheme();
  const completeOnboarding = useAuthStore(s => s.completeOnboarding);

  const handleNext = async () => {
    await completeOnboarding();
    router.replace('/(public)/login');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={styles.content}>
        
        {/* Placeholder for the phone illustration */}
        <View style={styles.imageContainer}>
          <View style={[styles.phoneMockup, { backgroundColor: colors.brand.primaryLight }]}>
             <MaterialCommunityIcons name="sprout" size={80} color={colors.brand.primary} />
             <View style={styles.mockupOverlay}>
               <View style={[styles.mockupItem, { backgroundColor: colors.brand.primary }]} />
               <View style={[styles.mockupItem, { backgroundColor: colors.semantic.warning }]} />
               <View style={[styles.mockupItem, { backgroundColor: colors.semantic.info }]} />
             </View>
          </View>
        </View>

        <Text style={[typography.title, styles.title, { color: colors.text.primary }]}>
          Smart Farming{'\n'}Made Simple
        </Text>

        <Text style={[typography.body, styles.description, { color: colors.text.secondary }]}>
          Get AI insights, weather updates, market prices and more in one powerful app.
        </Text>

        {/* Pagination Dots */}
        <View style={styles.pagination}>
          <View style={[styles.dot, styles.dotActive, { backgroundColor: colors.brand.primary }]} />
          <View style={[styles.dot, { backgroundColor: colors.border }]} />
          <View style={[styles.dot, { backgroundColor: colors.border }]} />
        </View>
      </View>

      <View style={[styles.footer, { paddingHorizontal: spacing.xl }]}>
        <Button 
          label="Next" 
          onPress={handleNext}
          style={{ width: '100%', marginBottom: spacing.base }}
        />
        
        <TouchableOpacity onPress={handleNext}>
          <Text style={[typography.label, { color: colors.text.secondary, textAlign: 'center', padding: spacing.sm }]}>
            Skip
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 40,
  },
  imageContainer: {
    height: 300,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  phoneMockup: {
    width: 180,
    height: 320,
    borderRadius: 24,
    borderWidth: 8,
    borderColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  mockupOverlay: {
    position: 'absolute',
    bottom: 20,
    flexDirection: 'row',
    gap: 8,
  },
  mockupItem: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  title: {
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 24,
  },
  footer: {
    paddingBottom: 40,
    alignItems: 'center',
  },
});
