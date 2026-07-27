import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { AdminButton, AdminField, ChoiceRow, ConfirmDialog, PageHeader, Section } from '@/components/admin/AdminUI';
import { StateView } from '@/components/ui/StateView';
import { useTheme } from '@/theme/ThemeProvider';

export default function Notifications() {
  const { colors } = useTheme();
  const [form, setForm] = useState({ title: '', body: '', role: '' });
  const [pending, setPending] = useState(false);
  const recent = useQuery({ queryKey: ['admin-notifications'], queryFn: () => AdminApi.notifications({ limit: 25 }) });
  const send = useMutation({ mutationFn: (reason) => AdminApi.broadcast({ ...form, reason, type: 'system' }), onSuccess: (response) => { setForm({ title: '', body: '', role: '' }); setPending(false); Alert.alert('Notification sent', `${response.delivered || 0} active users received the broadcast.`); }, onError: (error) => Alert.alert('Could not send', error.message) });
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title="Notifications" subtitle="Broadcast audited system notifications to all active users or one role." />
    <Section title="Compose notification" subtitle="Every broadcast creates delivery records and an audit event.">
      <AdminField label="Title" value={form.title} onChangeText={(value) => setForm((current) => ({ ...current, title: value }))} placeholder="Notification title" />
      <AdminField label="Message" value={form.body} onChangeText={(value) => setForm((current) => ({ ...current, body: value }))} placeholder="Message body" multiline />
      <ChoiceRow label="Audience" value={form.role} options={[{ label: 'All active users', value: '' }, 'farmer', 'buyer', 'admin']} onChange={(role) => setForm((current) => ({ ...current, role }))} />
      <AdminButton label="Review and send" disabled={!form.title.trim() || !form.body.trim()} onPress={() => setPending(true)} />
    </Section>
    <Section title="Recent notifications" subtitle="Recent delivery records from the database.">
      <StateView loading={recent.isLoading} error={recent.error} empty={!recent.isLoading && !(recent.data?.data || []).length} onRetry={recent.refetch} />
      {(recent.data?.data || []).map((item) => <View key={item.id} style={[styles.row, { borderBottomColor: colors.border }]}><View style={{ flex: 1 }}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.title}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 3 }}>{item.user_name} · {item.type}</Text></View><Text style={{ color: colors.text.secondary, fontSize: 11 }}>{new Date(item.created_at).toLocaleString()}</Text></View>)}
    </Section>
    <ConfirmDialog open={pending} title="Send notification broadcast?" message={`Audience: ${form.role || 'all active users'}. This action cannot be undone.`} confirmLabel="Send notification" busy={send.isPending} onCancel={() => setPending(false)} onConfirm={(reason) => send.mutateAsync(reason)} />
  </ScrollView>;
}
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingVertical: 9 } });
