import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, ChoiceRow, ConfirmDialog, DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

const roles = ['farmer', 'buyer', 'moderator', 'support', 'analyst', 'admin', 'super_admin'];

export default function UserDetail() {
  const { userId } = useLocalSearchParams();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-user', userId], queryFn: () => AdminApi.user(userId) });
  const user = query.data?.data;
  const [pending, setPending] = useState(null);
  const update = useMutation({
    mutationFn: ({ body }) => AdminApi.updateUser(userId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', userId] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setPending(null);
    },
  });
  const remove = useMutation({
    mutationFn: (reason) => AdminApi.deleteUser(userId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      router.replace('/(admin)/(tabs)/users');
    },
  });
  if (query.isLoading || query.error || !user) {
    return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !user} onRetry={query.refetch} /></ScrollView>;
  }
  const execute = (reason) => {
    if (pending.type === 'delete') return remove.mutateAsync(reason);
    return update.mutateAsync({ body: { ...pending.body, reason } });
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
      <PageHeader
        title={user.name}
        subtitle={`${user.email} · Joined ${new Date(user.created_at).toLocaleDateString()}`}
        actions={<><StatusPill value={user.active ? 'active' : 'inactive'} /><StatusPill value={user.email_verified ? 'verified' : 'unverified'} /></>}
      />
      <View style={styles.columns}>
        <Section title="Profile and access" style={styles.column}>
          <DetailRow label="Email" value={user.email} />
          <DetailRow label="Phone" value={user.phone} />
          <DetailRow label="Address" value={user.address} />
          <DetailRow label="Locale" value={user.locale} />
          <DetailRow label="Role"><StatusPill value={user.role} /></DetailRow>
          <View style={{ marginTop: 14 }}><ChoiceRow label="Assign role" value={user.role} options={roles} onChange={(role) => role !== user.role && setPending({ type: 'update', title: 'Change user role?', label: 'Change role', body: { role }, message: `Assign ${role} access to ${user.name}.` })} /></View>
          <View style={styles.actions}>
            <AdminButton label={user.active ? 'Deactivate account' : 'Activate account'} tone={user.active ? 'danger' : 'secondary'} onPress={() => setPending({ type: 'update', title: `${user.active ? 'Deactivate' : 'Activate'} account?`, label: user.active ? 'Deactivate' : 'Activate', body: { active: !user.active }, message: 'This changes the user’s ability to access AgriSmart.' })} />
            <AdminButton label={user.email_verified ? 'Mark unverified' : 'Verify email'} tone="secondary" onPress={() => setPending({ type: 'update', title: 'Change verification status?', label: 'Update verification', body: { email_verified: !user.email_verified }, message: 'Confirm the email-verification status change.' })} />
            <AdminButton label="Delete user" tone="danger" onPress={() => setPending({ type: 'delete', title: 'Delete this user?', label: 'Delete user', message: 'The user will be soft-deleted and deactivated.' })} />
          </View>
        </Section>
        <Section title={`Farms (${user.farms?.length || 0})`} style={styles.column}>
          <RecordList rows={user.farms} primary={(item) => item.name} secondary={(item) => `${item.address || 'No address'} · ${item.active ? 'Active' : 'Inactive'}`} empty="No farms owned by this user." />
        </Section>
      </View>
      <View style={styles.columns}>
        <Section title="Recent orders" style={styles.column}>
          <RecordList rows={user.orders} primary={(item) => item.order_number} secondary={(item) => `${item.status} · PKR ${Number(item.total || 0).toLocaleString()}`} empty="No buying or selling orders." />
        </Section>
        <Section title="Subscription history" style={styles.column}>
          <RecordList rows={user.subscriptions} primary={(item) => item.plan_name} secondary={(item) => `${item.status} · ${new Date(item.started_at).toLocaleDateString()} to ${item.ends_at ? new Date(item.ends_at).toLocaleDateString() : 'No expiry'}`} empty="No subscription history." />
        </Section>
      </View>
      <View style={styles.columns}>
        <Section title="AI usage" style={styles.column}>
          <RecordList rows={user.usage} primary={(item) => `${item.usage_date} · ${item.usage_type}`} secondary={(item) => `${item.uses} requests · ${item.status}`} empty="No AI activity." />
        </Section>
        <Section title="User audit trail" style={styles.column}>
          <RecordList rows={user.audit} primary={(item) => item.action} secondary={(item) => `${item.reason || 'No reason'} · ${new Date(item.created_at).toLocaleString()}`} empty="No user audit events." />
        </Section>
      </View>
      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.title}
        message={pending?.message}
        confirmLabel={pending?.label}
        tone={pending?.type === 'delete' || pending?.body?.active === false ? 'danger' : 'primary'}
        busy={update.isPending || remove.isPending}
        onCancel={() => setPending(null)}
        onConfirm={execute}
      />
    </ScrollView>
  );
}

function RecordList({ rows = [], primary, secondary, empty }) {
  const { colors } = useTheme();
  if (!rows.length) return <Text style={{ color: colors.text.secondary, marginTop: 10 }}>{empty}</Text>;
  return <View style={{ marginTop: 8 }}>{rows.slice(0, 12).map((item) => <View key={item.id || `${primary(item)}-${secondary(item)}`} style={[styles.record, { borderBottomColor: colors.border }]}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{primary(item)}</Text><Text style={{ color: colors.text.secondary, marginTop: 3, fontSize: 12 }}>{secondary(item)}</Text></View>)}</View>;
}

const styles = StyleSheet.create({
  content: { padding: 22, gap: 14 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  column: { flexGrow: 1, flexBasis: 310 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  record: { paddingVertical: 10, borderBottomWidth: 1 },
});
