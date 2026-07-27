import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, AdminField, ConfirmDialog, DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

export default function SubscriptionDetail() {
  const { subscriptionId } = useLocalSearchParams();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-subscription', subscriptionId], queryFn: () => AdminApi.subscription(subscriptionId) });
  const subscription = query.data?.data;
  const [pending, setPending] = useState(null);
  const [days, setDays] = useState('30');
  const extend = useMutation({ mutationFn: (reason) => AdminApi.extendSubscription(subscriptionId, { days: Number(days), reason }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-subscription', subscriptionId] }); setPending(null); }, onError: (error) => Alert.alert('Could not extend', error.message) });
  const cancel = useMutation({ mutationFn: (reason) => AdminApi.cancelSubscription(subscriptionId, reason), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-subscription', subscriptionId] }); setPending(null); }, onError: (error) => Alert.alert('Could not cancel', error.message) });
  if (query.isLoading || query.error || !subscription) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !subscription} onRetry={query.refetch} /></ScrollView>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title={`${subscription.user_name} · ${subscription.plan_name}`} subtitle={`${subscription.email} · Subscription ${subscription.id}`} actions={<StatusPill value={subscription.status} />} />
    <View style={styles.actions}><AdminButton label="Extend subscription" icon="add-circle-outline" onPress={() => setPending({ type: 'extend', title: 'Extend subscription?', message: `Add ${days} days to the current entitlement.` })} /><AdminButton label="Cancel subscription" tone="danger" onPress={() => setPending({ type: 'cancel', title: 'Cancel subscription?', message: 'The active entitlement will stop and the reason will be audited.' })} /></View>
    <Section title="Current entitlement"><DetailRow label="User" value={`${subscription.user_name} · ${subscription.email}`} /><DetailRow label="Plan" value={subscription.plan_name} /><DetailRow label="Status"><StatusPill value={subscription.status} /></DetailRow><DetailRow label="Started" value={new Date(subscription.started_at).toLocaleString()} /><DetailRow label="Expires" value={subscription.ends_at ? new Date(subscription.ends_at).toLocaleString() : 'No expiry'} /><DetailRow label="Billing cycle" value={subscription.billing_cycle} /><DetailRow label="Paid amount" value={subscription.paid_amount != null ? `PKR ${Number(subscription.paid_amount).toLocaleString()}` : 'Complimentary or unavailable'} /></Section>
    <View style={styles.columns}><Section title="Subscription history" style={styles.column}><Records rows={subscription.history} empty="No history." render={(item) => <><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.action} · {item.plan_name}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{item.reason || 'No reason'} · {item.actor_name || 'System'} · {new Date(item.created_at).toLocaleString()}</Text></>} /></Section><Section title="Payment history" style={styles.column}><Records rows={subscription.payments} empty="No payment requests." render={(item) => <><View style={styles.row}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.transaction_ref}</Text><StatusPill value={item.status} /></View><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{item.plan_name} · PKR {Number(item.paid_amount || 0).toLocaleString()} · {new Date(item.created_at).toLocaleString()}</Text></>} /></Section></View>
    <Section title="Subscription audit trail"><Records rows={subscription.audit} empty="No audit events." render={(item) => <><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.action}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{item.actor_name || 'System'} · {item.reason || 'No reason'} · {new Date(item.created_at).toLocaleString()}</Text></>} /></Section>
    <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel={pending?.type === 'cancel' ? 'Cancel subscription' : 'Extend subscription'} tone={pending?.type === 'cancel' ? 'danger' : 'primary'} busy={extend.isPending || cancel.isPending} onCancel={() => setPending(null)} onConfirm={(reason) => pending.type === 'cancel' ? cancel.mutateAsync(reason) : extend.mutateAsync(reason)} />
    <View style={{ marginTop: -8 }}><AdminField label="Extension days" value={days} onChangeText={setDays} keyboardType="number-pad" placeholder="30" /></View>
  </ScrollView>;
}
function Records({ rows = [], empty, render }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((row) => <View key={row.id} style={[styles.record, { borderBottomColor: colors.border }]}>{render(row)}</View>)}</View> : <Text style={{ color: colors.text.secondary }}>{empty}</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 310 }, record: { paddingVertical: 10, borderBottomWidth: 1 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 } });
