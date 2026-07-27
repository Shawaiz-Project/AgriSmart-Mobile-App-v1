import React from 'react';
import { Text, View } from 'react-native';
import { Screen } from './Screen';
import { Button } from './Button';
import { useTheme } from '@/theme/ThemeProvider';
import { router } from 'expo-router';
export function PlaceholderScreen({ title, subtitle, bullets = [], ctaLabel, ctaHref }) { const { colors, spacing, radius, typography } = useTheme(); return <Screen title={title} subtitle={subtitle}><View style={{ backgroundColor: colors.surface.card, borderRadius: radius.lg, padding: spacing.base, gap: spacing.sm, borderWidth: 1, borderColor: colors.border }}>{bullets.map((b) => <Text key={b} style={[typography.body, { color: colors.text.primary }]}>• {b}</Text>) || null}</View>{ctaLabel && ctaHref ? <Button label={ctaLabel} onPress={() => router.push(ctaHref)}/> : null}</Screen>; }
