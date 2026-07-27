import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Linking } from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

export default function Support() {
  const { colors, typography, shadows } = useTheme();

  const handleEmail = () => {
    Linking.openURL('mailto:support@agrismart.com');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16 }]}>Support & FAQ</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        <View style={[styles.contactCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
          <MaterialCommunityIcons name="headset" size={48} color={colors.brand.primary} />
          <Text style={[typography.title, { color: colors.text.primary, marginTop: 16, textAlign: 'center' }]}>How can we help?</Text>
          <Text style={[typography.body, { color: colors.text.secondary, textAlign: 'center', marginTop: 8 }]}>
            Our team is here to assist you with any questions or issues.
          </Text>
          
          <TouchableOpacity style={[styles.contactBtn, { backgroundColor: colors.brand.primary }]} onPress={handleEmail}>
            <MaterialCommunityIcons name="email-outline" size={20} color="#FFF" />
            <Text style={[typography.label, { color: '#FFF', marginLeft: 8 }]}>Email Support</Text>
          </TouchableOpacity>
        </View>

        <Text style={[typography.h2, { color: colors.text.primary, marginTop: 32, marginBottom: 16 }]}>Frequently Asked Questions</Text>
        
        {[
          { q: 'How do I scan a crop for disease?', a: 'Go to the Scan tab, take a clear photo of the affected leaf, and our AI will analyze it and provide treatment recommendations instantly.' },
          { q: 'How is the market price calculated?', a: 'We aggregate daily data from AMIS (Agriculture Management Information System) for major wholesale markets across Pakistan.' },
          { q: 'Can I use the app offline?', a: 'Certain features like viewing saved prices and past scans work offline, but you need an internet connection to perform new AI scans or fetch the latest market prices.' },
        ].map((faq, idx) => (
          <View key={idx} style={[styles.faqItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
            <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>{faq.q}</Text>
            <Text style={[typography.body, { color: colors.text.secondary }]}>{faq.a}</Text>
          </View>
        ))}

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
  contactCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 24,
  },
  faqItem: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  }
});
