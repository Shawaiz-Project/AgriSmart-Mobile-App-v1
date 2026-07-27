import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, SafeAreaView,
  TouchableOpacity, Alert, ActivityIndicator, TextInput
} from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CropsApi } from '@/api/endpoints';
import { useTheme } from '@/theme/ThemeProvider';

// ── Pill selector ──────────────────────────────────────────────
function PillGroup({ options, value, onSelect, colors, typography }) {
  return (
    <View style={pill.row}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            style={[
              pill.btn,
              { borderColor: active ? opt.color : colors.border,
                backgroundColor: active ? opt.color + '18' : colors.surface.card }
            ]}
          >
            <MaterialCommunityIcons name={opt.icon} size={16} color={active ? opt.color : colors.text.secondary} />
            <Text style={[typography.caption, { color: active ? opt.color : colors.text.secondary, fontWeight: active ? '700' : '400', marginLeft: 6 }]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
const pill = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5 },
});

// ── Options ─────────────────────────────────────────────────────
const HEALTH_OPTIONS = [
  { value: 'good',     label: 'Good',     icon: 'heart-pulse',  color: '#2e7d32' },
  { value: 'moderate', label: 'Moderate', icon: 'heart-outline', color: '#ef6c00' },
  { value: 'poor',     label: 'Poor',     icon: 'heart-broken', color: '#c62828' },
];
const STATUS_OPTIONS = [
  { value: 'active',    label: 'Active',    icon: 'sprout',         color: '#2e7d32' },
  { value: 'completed', label: 'Completed', icon: 'check-decagram', color: '#1565c0' },
];

// ── Simple text field ───────────────────────────────────────────
function LabeledInput({ label, value, onChangeText, placeholder, multiline, keyboardType, colors, typography }) {
  return (
    <View style={inp.wrap}>
      <Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.secondary}
        multiline={multiline}
        keyboardType={keyboardType || 'default'}
        style={[
          inp.field,
          { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.card,
            minHeight: multiline ? 100 : 48, textAlignVertical: multiline ? 'top' : 'center', paddingTop: multiline ? 12 : 0 }
        ]}
      />
    </View>
  );
}
const inp = StyleSheet.create({
  wrap: { marginBottom: 20 },
  field: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
});

// ── Main Screen ─────────────────────────────────────────────────
export default function EditCropScreen() {
  const { cropId } = useLocalSearchParams();
  const { colors, typography, shadows } = useTheme();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    farm_id: '', name: '', variety: '', sown_at: '', expected_harvest_at: '',
    health_status: 'good', notes: '', status: 'active', completed_at: ''
  });

  const { data, isLoading } = useQuery({
    queryKey: ['crop', cropId],
    queryFn: () => CropsApi.get(cropId),
    enabled: !!cropId,
  });

  useEffect(() => {
    if (data?.data) {
      const c = data.data;
      const fmt = (d) => d ? d.slice(0, 10) : '';   // ISO date → YYYY-MM-DD
      setForm({
        farm_id:              c.farm_id || '',
        name:                 c.name || '',
        variety:              c.variety || '',
        sown_at:              fmt(c.sown_at),
        expected_harvest_at:  fmt(c.expected_harvest_at),
        health_status:        c.health_status || 'good',
        notes:                c.notes || '',
        status:               c.status || 'active',
        completed_at:         fmt(c.completed_at),
      });
    }
  }, [data]);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const updateMutation = useMutation({
    mutationFn: () => {
      const payload = {
        farm_id:             form.farm_id,
        name:                form.name,
        variety:             form.variety || null,
        sown_at:             form.sown_at || null,
        expected_harvest_at: form.expected_harvest_at || null,
        health_status:       form.health_status,
        notes:               form.notes || null,
        status:              form.status,
        completed_at:        form.status === 'completed' ? (form.completed_at || null) : null,
      };
      return CropsApi.update(cropId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crops'] });
      qc.invalidateQueries({ queryKey: ['crop', cropId] });
      router.back();
    },
    onError: (e) => Alert.alert('Unable to save', e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => CropsApi.remove(cropId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crops'] });
      router.dismissAll();
      router.push('/(app)/(tabs)/farms');
    },
    onError: (e) => Alert.alert('Unable to delete', e.message),
  });

  const confirmDelete = () =>
    Alert.alert('Delete Crop', 'This action cannot be undone. Delete this crop?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
    ]);

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.surface.background }]}>
        <ActivityIndicator size="large" color={colors.brand.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <Stack.Screen options={{ headerTitle: 'Edit Crop' }} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ── Crop Name ── */}
        <LabeledInput label="Crop Name" value={form.name} onChangeText={(v) => set('name', v)} placeholder="e.g. Wheat" colors={colors} typography={typography} />

        {/* ── Variety ── */}
        <LabeledInput label="Variety (optional)" value={form.variety} onChangeText={(v) => set('variety', v)} placeholder="e.g. Durum" colors={colors} typography={typography} />

        {/* ── Health Status ── */}
        <View style={{ marginBottom: 20 }}>
          <Text style={[typography.label, { color: colors.text.primary, marginBottom: 12 }]}>Health Status</Text>
          <PillGroup options={HEALTH_OPTIONS} value={form.health_status} onSelect={(v) => set('health_status', v)} colors={colors} typography={typography} />
        </View>

        {/* ── Crop Status ── */}
        <View style={{ marginBottom: 20 }}>
          <Text style={[typography.label, { color: colors.text.primary, marginBottom: 12 }]}>Crop Status</Text>
          <PillGroup options={STATUS_OPTIONS} value={form.status} onSelect={(v) => set('status', v)} colors={colors} typography={typography} />
        </View>

        {/* ── Dates ── */}
        <LabeledInput label="Sown Date (YYYY-MM-DD)" value={form.sown_at} onChangeText={(v) => set('sown_at', v)} placeholder="e.g. 2025-03-15" colors={colors} typography={typography} />
        <LabeledInput label="Expected Harvest Date (YYYY-MM-DD)" value={form.expected_harvest_at} onChangeText={(v) => set('expected_harvest_at', v)} placeholder="e.g. 2025-07-20" colors={colors} typography={typography} />

        {/* ── Completed Date (only when status = completed) ── */}
        {form.status === 'completed' && (
          <LabeledInput
            label="Completion Date (YYYY-MM-DD)"
            value={form.completed_at}
            onChangeText={(v) => set('completed_at', v)}
            placeholder="e.g. 2025-07-20"
            colors={colors}
            typography={typography}
          />
        )}

        {/* ── Notes ── */}
        <LabeledInput label="Notes (optional)" value={form.notes} onChangeText={(v) => set('notes', v)} placeholder="Any observations or notes..." multiline colors={colors} typography={typography} />

        {/* ── Delete ── */}
        <TouchableOpacity onPress={confirmDelete} style={[styles.deleteBtn, { backgroundColor: '#ffebee' }]}>
          <MaterialCommunityIcons name="trash-can-outline" size={18} color="#c62828" />
          <Text style={[typography.body, { color: '#c62828', fontWeight: '700', marginLeft: 8 }]}>Delete Crop</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Save button ── */}
      <View style={[styles.footer, { backgroundColor: colors.surface.background, borderTopColor: colors.border }]}>
        <TouchableOpacity
          disabled={!form.name || updateMutation.isPending}
          onPress={() => updateMutation.mutate()}
          style={[styles.saveBtn, { backgroundColor: (!form.name || updateMutation.isPending) ? colors.border : colors.brand.primary }]}
        >
          {updateMutation.isPending
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={styles.saveBtnText}>Save Changes</Text>
          }
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content:   { padding: 20, paddingBottom: 40 },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, marginTop: 8 },
  footer:    { padding: 20, borderTopWidth: 1 },
  saveBtn:   { paddingVertical: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
