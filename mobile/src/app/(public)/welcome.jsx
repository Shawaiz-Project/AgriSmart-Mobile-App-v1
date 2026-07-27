import React from 'react';
import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
export default function Welcome() { const { colors, spacing, radius, typography } = useTheme(); return <Screen title='AgriSmart' subtitle='Smart farming for a better tomorrow'><View style={{ backgroundColor: colors.brand.primaryLight, borderRadius: radius.xl, padding: spacing.xxl, gap: spacing.base }}><Text style={[typography.body, { color: colors.text.primary }]}>Production Expo app for farmers, buyers, and administrators.</Text><Button label='Sign in' onPress={() => router.push('/(public)/login')}/><Button label='Create account' variant='secondary' onPress={() => router.push('/(public)/signup')}/></View></Screen>; }
