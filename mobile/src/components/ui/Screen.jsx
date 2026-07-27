import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
export function Screen({ title, subtitle, children, scroll = true }) { const { colors, spacing, typography } = useTheme(); const content = <View style={{ flex: 1, padding: spacing.base, gap: spacing.md }}>{title ? <Text style={[styles.title, { color: colors.text.primary }, typography.title]}>{title}</Text> : null}{subtitle ? <Text style={[styles.subtitle, { color: colors.text.secondary }, typography.body]}>{subtitle}</Text> : null}{children}</View>; return <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface.background }}>{scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }}>{content}</ScrollView> : content}</SafeAreaView>; }
const styles = StyleSheet.create({ title: { marginBottom: 4 }, subtitle: { marginBottom: 8 } });
