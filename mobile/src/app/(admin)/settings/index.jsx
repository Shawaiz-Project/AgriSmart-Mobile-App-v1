import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, AdminField, ConfirmDialog, PageHeader, Section } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

export default function Settings() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-settings'], queryFn: AdminApi.settings });
  const [values, setValues] = useState({});
  const [pending, setPending] = useState(null);
  useEffect(() => {
    if (query.data?.data) setValues(Object.fromEntries(query.data.data.map((item) => [item.key, item.value || ''])));
  }, [query.data]);
  const save = useMutation({ mutationFn: ({ key, value, reason }) => AdminApi.updateSetting(key, { value: value ?? values[key], reason }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-settings'] }); setPending(null); }, onError: (error) => Alert.alert('Could not save setting', error.message) });
  if (query.isLoading || query.error) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} onRetry={query.refetch} /></ScrollView>;
  const rows = query.data?.data || [];
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title="System settings" subtitle="Operational configuration backed by app_settings. Every change is confirmed and audited." />
    <Section title="Configured settings"><View style={styles.grid}>{rows.map((item) => <View key={item.key} style={[styles.setting, { borderColor: colors.border, backgroundColor: colors.surface.card }]}><AdminField label={item.key} value={values[item.key]} onChangeText={(value) => setValues((current) => ({ ...current, [item.key]: value }))} multiline={String(values[item.key] || '').length > 80} /><Text style={{ color: colors.text.secondary, fontSize: 11 }}>{item.description || (item.public ? 'Public setting' : 'Private setting')} · Updated {item.updated_at ? new Date(item.updated_at).toLocaleString() : 'not recorded'}</Text><AdminButton compact label="Save setting" onPress={() => setPending({ key: item.key, title: `Save ${item.key}?`, message: 'This configuration change will be applied to the backend and audited.' })} /></View>)}</View></Section>
    <Section title="Add setting"><AdminField label="Setting key" value={values.__newKey || ''} onChangeText={(value) => setValues((current) => ({ ...current, __newKey: value }))} placeholder="example: maintenance_mode" /><AdminField label="Value" value={values.__newValue || ''} onChangeText={(value) => setValues((current) => ({ ...current, __newValue: value }))} placeholder="true or false" /><AdminButton label="Save new setting" disabled={!values.__newKey} onPress={() => setPending({ key: values.__newKey, value: values.__newValue, title: `Create ${values.__newKey}?`, message: 'This new operational setting will be applied and audited.' })} /></Section>
    <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel="Save setting" busy={save.isPending} onCancel={() => setPending(null)} onConfirm={(reason) => { if (pending.value !== undefined) setValues((current) => ({ ...current, [pending.key]: pending.value })); return save.mutateAsync({ key: pending.key, value: pending.value, reason }); }} />
  </ScrollView>;
}
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, setting: { flexGrow: 1, flexBasis: 330, borderWidth: 1, borderRadius: 10, padding: 14, gap: 8 } });
