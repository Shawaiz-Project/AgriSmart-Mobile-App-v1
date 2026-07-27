import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { AdminButton, AdminField, AdminModal, ChoiceRow, ConfirmDialog, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

export default function Subscriptions() {
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const [grant, setGrant] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [pending, setPending] = useState(null);
  const usersQuery = useQuery({ queryKey: ['admin-grant-users', userSearch], queryFn: () => AdminApi.users({ q: userSearch.trim() || undefined, limit: 20 }), enabled: Boolean(grant) });
  const users = usersQuery.data?.data || [];
  const mutation = useMutation({ mutationFn: ({ userId, body }) => AdminApi.grantSubscription(userId, body), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] }); setGrant(null); setPending(null); }, onError: (error) => Alert.alert('Could not grant access', error.message) });
  const openGrant = (user = {}) => { setUserSearch(''); setGrant({ user_id: user.id || user.user_id || '', user_name: user.name || user.user_name || '', user_email: user.email || user.user_email || '', plan_code: user.plan_code === 'pro' ? 'pro' : 'premium', days: '30' }); };
  const submit = (reason) => mutation.mutateAsync({ userId: grant.user_id, body: { plan_code: grant.plan_code, days: Number(grant.days), reason } });
  return <>
    <AdminResourceScreen
      title="Subscription administration"
      subtitle="Active entitlement status, expiry, payment history, complimentary access, extensions and cancellations."
      queryKey="admin-subscriptions"
      queryFn={AdminApi.subscriptions}
      filterDefinitions={[{key:'plan',label:'Plan',options:['free','premium','pro']},{key:'status',label:'Status',options:['active','cancelled','expired']}]}
      toolbar={<AdminButton compact label="Grant complimentary access" icon="gift-outline" onPress={() => openGrant()} />}
      columns={[{key:'user_name',label:'User'},{key:'plan_name',label:'Plan',render:(row)=><StatusPill value={row.plan_code}/>},{key:'status',label:'Status',render:(row)=><StatusPill value={row.status}/>},{key:'started_at',label:'Started',render:(row)=>new Date(row.started_at).toLocaleDateString()},{key:'ends_at',label:'Expires',render:(row)=>row.ends_at?new Date(row.ends_at).toLocaleDateString():'No expiry'},{key:'billing_cycle',label:'Billing'}]}
      actions={(row)=><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><ActionButton label="Open history" onPress={()=>router.push(`/(admin)/subscriptions/${row.id}`)} /><ActionButton label="Grant plan" onPress={() => openGrant(row)} /></View>}
    />
    <AdminModal open={Boolean(grant)} title="Grant complimentary access" subtitle="Find the user below, review their UUID and details, then create an audited complimentary subscription." onClose={() => setGrant(null)} footer={<><AdminButton label="Cancel" tone="ghost" onPress={() => setGrant(null)} /><AdminButton label="Continue" disabled={!grant?.user_id || !Number(grant?.days)} onPress={() => setPending({ title: 'Grant complimentary access?', message: 'The selected user will receive the selected plan for the configured number of days.' })} /></>}>
      <AdminField label="Search users" value={userSearch} onChangeText={setUserSearch} placeholder="Search by name, email, or phone" />
      {grant?.user_id ? <View style={{ borderWidth: 1, borderColor: colors.brand.primary, borderRadius: 8, padding: 11, gap: 3, backgroundColor: colors.brand.primaryLight }}><Text style={{ color: colors.text.primary, fontWeight: '900' }}>Selected: {grant.user_name || 'User'}</Text><Text style={{ color: colors.text.secondary }}>{grant.user_email || 'No email'}</Text><Text selectable style={{ color: colors.brand.primary, fontSize: 12 }}>UUID: {grant.user_id}</Text></View> : <Text style={{ color: colors.text.secondary }}>Select a user to reveal and use their UUID.</Text>}
      {usersQuery.isLoading ? <Text style={{ color: colors.text.secondary }}>Searching users...</Text> : null}
      {!usersQuery.isLoading && users.map((user) => <Pressable key={user.id} onPress={() => setGrant((current) => ({ ...current, user_id: user.id, user_name: user.name, user_email: user.email }))} style={{ borderWidth: 1, borderColor: grant?.user_id === user.id ? colors.brand.primary : colors.border, borderRadius: 8, padding: 11, gap: 3, backgroundColor: colors.surface.card }}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{user.name || 'Unnamed user'}</Text><Text style={{ color: colors.text.secondary }}>{user.email || user.phone || 'No contact detail'}</Text><Text selectable style={{ color: colors.text.secondary, fontSize: 11 }}>UUID: {user.id}</Text><Text onPress={() => router.push(`/(admin)/users/${user.id}`)} style={{ color: colors.brand.primary, fontWeight: '800', marginTop: 3 }}>Open user details</Text></Pressable>)}
      {!usersQuery.isLoading && !users.length ? <Text style={{ color: colors.text.secondary }}>No matching users found.</Text> : null}
      <ChoiceRow label="Plan" value={grant?.plan_code} options={[{ label: 'Premium', value: 'premium' }, { label: 'Pro', value: 'pro' }]} onChange={(value) => setGrant((current) => ({ ...current, plan_code: value }))} />
      <AdminField label="Days" value={grant?.days} onChangeText={(value) => setGrant((current) => ({ ...current, days: value }))} keyboardType="number-pad" />
    </AdminModal>
    <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel="Grant access" busy={mutation.isPending} onCancel={() => setPending(null)} onConfirm={submit} />
  </>;
}
