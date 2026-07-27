import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';

export function LegalDocument({ title, intro, sections }) {
  const { colors, typography } = useTheme();
  return <SafeAreaView style={[styles.screen, { backgroundColor: colors.surface.background }]}>
    <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface.card }]}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><MaterialCommunityIcons name="arrow-left" size={23} color={colors.text.primary} /></TouchableOpacity>
      <Text style={[typography.h2, { color: colors.text.primary, flex: 1 }]}>{title}</Text>
    </View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.intro, { backgroundColor: colors.brand.primaryLight, borderColor: colors.border }]}>
        <MaterialCommunityIcons name="leaf" size={27} color={colors.brand.primary} />
        <Text style={[typography.title, { color: colors.text.primary }]}>{title}</Text>
        <Text style={[typography.caption, { color: colors.text.secondary }]}>Last updated: July 27, 2026</Text>
      </View>
      <Text style={[typography.body, { color: colors.text.secondary, lineHeight: 22 }]}>{intro}</Text>
      {sections.map((section) => <View key={section.title} style={[styles.section, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
        <Text style={[typography.subtitle, { color: colors.text.primary }]}>{section.title}</Text>
        {section.paragraphs.map((paragraph) => <Text key={paragraph} style={[typography.body, { color: colors.text.secondary, lineHeight: 22 }]}>{paragraph}</Text>)}
      </View>)}
      <View style={[styles.contact, { borderColor: colors.border }]}><Text style={[typography.caption, { color: colors.text.secondary, textAlign: 'center' }]}>Questions about this document? Contact AgriSmart support at support@agrismart.app.</Text></View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, header: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderBottomWidth: 1 }, back: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19 }, content: { padding: 16, gap: 14, paddingBottom: 34 }, intro: { borderWidth: 1, borderRadius: 14, padding: 18, alignItems: 'center', gap: 8 }, section: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 9 }, contact: { marginTop: 4, padding: 15, borderTopWidth: 1 },
});
