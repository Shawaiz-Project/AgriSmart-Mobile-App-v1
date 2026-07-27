import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
export function Card({ title, subtitle, children, onPress, right }) {
  const { colors, spacing, radius, typography } = useTheme();
  const body = <View style={{ backgroundColor: colors.surface.card, borderRadius: radius.lg, padding: spacing.base, gap: spacing.sm, borderWidth: 1, borderColor: colors.border }}>
    {(title || right) ? <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', gap:8 }}><View style={{ flex:1 }}>{title ? <Text style={[typography.subtitle,{color:colors.text.primary}]}>{title}</Text>:null}{subtitle ? <Text style={[typography.caption,{color:colors.text.secondary,marginTop:3}]}>{subtitle}</Text>:null}</View>{right}</View>:null}
    {children}
  </View>;
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}
