import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

export function PageHeader({ eyebrow = 'ADMIN CONSOLE', title, subtitle, actions }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.pageHeader, width < 640 && styles.pageHeaderMobile]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={[styles.pageTitle, { color: colors.text.primary }]}>{title}</Text>
        {subtitle ? <Text style={[styles.pageSubtitle, { color: colors.text.secondary }]}>{subtitle}</Text> : null}
      </View>
      {actions ? <View style={styles.headerActions}>{actions}</View> : null}
    </View>
  );
}

export function AdminButton({ label, onPress, icon, tone = 'primary', disabled = false, compact = false, loading = false }) {
  const { colors, isDark } = useTheme();
  const palette = tone === 'danger'
    ? { backgroundColor: isDark ? '#3A171B' : '#FDECEC', color: isDark ? '#FF9EA6' : '#B42318', borderColor: isDark ? '#74323A' : '#F5C2C0' }
    : tone === 'secondary'
      ? { backgroundColor: isDark ? '#133321' : '#F0FAF4', color: isDark ? '#83E6AA' : '#07552D', borderColor: isDark ? '#2C6B47' : '#AAD8BC' }
      : tone === 'ghost'
        ? { backgroundColor: 'transparent', color: colors.brand.primary, borderColor: colors.border }
        : { backgroundColor: colors.brand.primary, color: colors.text.inverse, borderColor: colors.brand.primary };
  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      accessibilityRole="button"
      style={[styles.button, compact && styles.buttonCompact, palette, disabled && { opacity: 0.45 }]}
    >
      {icon ? <Ionicons name={icon} size={compact ? 14 : 16} color={palette.color} /> : null}
      <Text style={{ color: palette.color, fontWeight: '800', fontSize: compact ? 12 : 13 }}>{loading ? 'Working…' : label}</Text>
    </Pressable>
  );
}

export function StatusPill({ value }) {
  const { isDark } = useTheme();
  const normalized = String(value ?? '').toLowerCase();
  const positive = ['active', 'verified', 'approved', 'completed', 'delivered', 'success', 'published', 'healthy', 'resolved'].includes(normalized);
  const negative = ['rejected', 'cancelled', 'failed', 'deleted', 'inactive', 'banned', 'poor'].includes(normalized);
  const colors = positive
    ? { bg: isDark ? '#153A25' : '#E9F6EE', fg: isDark ? '#75D99A' : '#147A43' }
    : negative
      ? { bg: isDark ? '#3A171B' : '#FDECEC', fg: isDark ? '#FF9EA6' : '#B42318' }
      : { bg: isDark ? '#3B3016' : '#FFF6E5', fg: isDark ? '#FFD27A' : '#9A6500' };
  return <View style={[styles.pill, { backgroundColor: colors.bg }]}><Text style={{ color: colors.fg, fontSize: 11, fontWeight: '800', textTransform: 'capitalize' }}>{String(value ?? 'unknown').replaceAll('_', ' ')}</Text></View>;
}

export function AdminField({ label, value, onChangeText, placeholder, multiline = false, keyboardType, secureTextEntry, style }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.fieldWrap, style]}>
      {label ? <Text style={[styles.fieldLabel, { color: colors.text.primary }]}>{label}</Text> : null}
      <TextInput
        value={value == null ? '' : String(value)}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.secondary}
        multiline={multiline}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        style={[styles.field, multiline && styles.fieldMultiline, { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.card }]}
      />
    </View>
  );
}

export function ChoiceRow({ label, value, options, onChange }) {
  const { colors } = useTheme();
  return (
    <View style={styles.choiceWrap}>
      {label ? <Text style={[styles.fieldLabel, { color: colors.text.primary }]}>{label}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choiceRow}>
        {options.map((option) => {
          const item = typeof option === 'string' ? { label: option, value: option } : option;
          const selected = String(value ?? '') === String(item.value);
          return (
            <Pressable key={String(item.value)} onPress={() => onChange(item.value)} style={[styles.choice, { borderColor: selected ? colors.brand.primary : colors.border, backgroundColor: selected ? colors.brand.primaryLight : colors.surface.card }]}>
              <Text style={{ color: selected ? colors.brand.primary : colors.text.secondary, fontWeight: selected ? '800' : '600', fontSize: 12 }}>{item.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function Section({ title, subtitle, children, style }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.sectionCard, { borderColor: colors.border, backgroundColor: colors.surface.card }, style]}>
      {title ? <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>{title}</Text> : null}
      {subtitle ? <Text style={{ color: colors.text.secondary, marginTop: 3, marginBottom: 10 }}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

export function DetailRow({ label, value, children }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
      <Text style={{ color: colors.text.secondary, fontSize: 12, flexBasis: 120 }}>{label}</Text>
      {children || <Text selectable style={{ color: colors.text.primary, fontWeight: '700', flex: 1, textAlign: 'right' }}>{value ?? '—'}</Text>}
    </View>
  );
}

export function AdminModal({ open, title, subtitle, children, onClose, footer, maxWidth = 620 }) {
  const { colors } = useTheme();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close dialog" />
        <View style={[styles.modalCard, { maxWidth, backgroundColor: colors.surface.card, borderColor: colors.border }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: colors.text.primary }]}>{title}</Text>
              {subtitle ? <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{subtitle}</Text> : null}
            </View>
            <Pressable onPress={onClose} style={[styles.closeButton, { backgroundColor: colors.surface.background }]}><Ionicons name="close" size={20} color={colors.text.primary} /></Pressable>
          </View>
          <ScrollView style={{ maxHeight: 560 }} contentContainerStyle={styles.modalBody}>{children}</ScrollView>
          {footer ? <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', tone = 'primary', requireReason = true, busy = false, onCancel, onConfirm }) {
  const { colors } = useTheme();
  const [reason, setReason] = useState('');
  const confirm = async () => {
    if (requireReason && !reason.trim()) return;
    await onConfirm(reason.trim());
    setReason('');
  };
  return (
    <AdminModal
      open={open}
      title={title}
      subtitle={message}
      onClose={onCancel}
      maxWidth={470}
      footer={<><AdminButton label="Cancel" tone="ghost" onPress={onCancel} /><AdminButton label={busy ? 'Working…' : confirmLabel} tone={tone} disabled={busy || (requireReason && !reason.trim())} onPress={confirm} /></>}
    >
      {requireReason ? <AdminField label="Reason" value={reason} onChangeText={setReason} placeholder="Required for the audit log" multiline /> : null}
      <Text style={{ color: colors.semantic.warning, fontSize: 12, lineHeight: 18 }}>This action is recorded in the audit log with your administrator identity and timestamp.</Text>
    </AdminModal>
  );
}

export function MiniBarChart({ data = [], valueKey = 'value', labelKey = 'series_date', color = '#1E7A4C', emptyText = 'No chart data in this range.' }) {
  const { colors } = useTheme();
  const values = data.map((item) => Number(item[valueKey] || 0));
  const max = Math.max(...values, 0);
  if (!data.length) return <Text style={{ color: colors.text.secondary }}>{emptyText}</Text>;
  const total = values.reduce((sum, item) => sum + item, 0);
  return (
    <View>
      <View style={[styles.chart, { borderBottomColor: colors.border }]}>
        {data.map((item, index) => {
          const height = max ? Math.max(5, (Number(item[valueKey] || 0) / max) * 118) : 5;
          return <View key={`${item[labelKey]}-${index}`} accessibilityLabel={`${item[labelKey]}: ${item[valueKey]}`} style={[styles.bar, { height, backgroundColor: color }]} />;
        })}
      </View>
      <Text style={{ color: colors.text.secondary, fontSize: 11, marginTop: 8 }}>Accessible summary: {data.length} data points, total {total.toLocaleString()}, highest {max.toLocaleString()}.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 },
  pageHeaderMobile: { flexDirection: 'column' },
  eyebrow: { color: '#1E7A4C', fontSize: 10, fontWeight: '900', letterSpacing: 1.25 },
  pageTitle: { fontSize: 27, fontWeight: '900', letterSpacing: -0.5, marginTop: 4 },
  pageSubtitle: { fontSize: 13, marginTop: 4, maxWidth: 680, lineHeight: 19 },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { minHeight: 42, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  buttonCompact: { minHeight: 32, paddingHorizontal: 9, borderRadius: 7 },
  pill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: '800' },
  field: { minHeight: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13 },
  fieldMultiline: { minHeight: 92, textAlignVertical: 'top' },
  choiceWrap: { gap: 6 },
  choiceRow: { gap: 7, paddingRight: 4 },
  choice: { minHeight: 36, paddingHorizontal: 11, borderWidth: 1, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  sectionCard: { borderWidth: 1, borderRadius: 11, padding: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '900' },
  detailRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1, paddingVertical: 8 },
  overlay: { flex: 1, backgroundColor: 'rgba(3,27,15,0.52)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  modalCard: { width: '100%', borderWidth: 1, borderRadius: 13, overflow: 'hidden' },
  modalHeader: { minHeight: 66, borderBottomWidth: 1, paddingHorizontal: 16, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalTitle: { fontSize: 19, fontWeight: '900' },
  closeButton: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F6F3' },
  modalBody: { padding: 16, gap: 12 },
  modalFooter: { borderTopWidth: 1, padding: 12, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  chart: { height: 128, flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingTop: 10, borderBottomWidth: 1, borderBottomColor: '#D8E4DB' },
  bar: { flex: 1, minWidth: 5, maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
