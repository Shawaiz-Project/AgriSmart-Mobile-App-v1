import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { secureStore } from '@/lib/secure-storage';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, AdminField, ConfirmDialog, DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');

export default function PaymentDetail() {
  const { paymentId } = useLocalSearchParams();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-payment', paymentId], queryFn: () => AdminApi.payment(paymentId) });
  const payment = query.data?.data;
  const [proofUri, setProofUri] = useState(null);
  const [proofToken, setProofToken] = useState(null);
  const [pending, setPending] = useState(null);
  const [approvedAmount, setApprovedAmount] = useState('');
  useEffect(() => {
    if (!payment) return undefined;
    let objectUrl;
    let cancelled = false;
    (async () => {
      try {
        const token = await secureStore.getAccessToken();
        const protectedUri = `${serverRoot}${payment.proof_url}`;
        if (typeof window === 'undefined') {
          if (!cancelled) {
            setProofUri(protectedUri);
            setProofToken(token);
          }
          return;
        }
        const response = await fetch(protectedUri, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) return;
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setProofUri(objectUrl);
      } catch {}
    })();
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [payment?.id, payment?.proof_url]);
  const review = useMutation({ mutationFn: () => AdminApi.reviewPayment(paymentId, { reason: 'Admin opened payment for review' }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-payment', paymentId] }); queryClient.invalidateQueries({ queryKey: ['admin-payments'] }); setPending(null); } });
  const approve = useMutation({ mutationFn: (reason) => AdminApi.approvePayment(paymentId, { reason, approved_amount: approvedAmount ? Number(approvedAmount) : undefined }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-payment', paymentId] }); queryClient.invalidateQueries({ queryKey: ['admin-payments'] }); setPending(null); } });
  const reject = useMutation({ mutationFn: (reason) => AdminApi.rejectPayment(paymentId, { reason }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-payment', paymentId] }); queryClient.invalidateQueries({ queryKey: ['admin-payments'] }); setPending(null); } });
  if (query.isLoading || query.error || !payment) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !payment} onRetry={query.refetch} /></ScrollView>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title={`Payment ${payment.transaction_ref}`} subtitle={`${payment.user_name} · ${payment.email} · ${payment.plan_name}`} actions={<StatusPill value={payment.status} />} />
    <View style={styles.actions}>{payment.status === 'pending' ? <AdminButton label="Mark under review" onPress={() => review.mutate()} disabled={review.isPending} /> : null}{['pending','under_review'].includes(payment.status) ? <><AdminButton label="Approve payment" onPress={() => setPending({ type: 'approve', title: 'Approve payment proof?', message: 'This will activate or replace the user subscription inside a database transaction.' })} /><AdminButton label="Reject proof" tone="danger" onPress={() => setPending({ type: 'reject', title: 'Reject payment proof?', message: 'A rejection reason is required and the user will be notified.' })} /></> : null}</View>
    <View style={styles.columns}><Section title="Payment request" style={styles.column}><DetailRow label="User" value={`${payment.user_name} · ${payment.email}`} /><DetailRow label="Phone" value={payment.phone} /><DetailRow label="Requested plan" value={payment.plan_name} /><DetailRow label="Payment method" value={payment.payment_method} /><DetailRow label="Required amount" value={`PKR ${Number(payment.required_amount || 0).toLocaleString()}`} /><DetailRow label="Submitted amount" value={`PKR ${Number(payment.paid_amount || 0).toLocaleString()}`} /><DetailRow label="Transaction ID" value={payment.transaction_ref} /><DetailRow label="Sender name" value={payment.sender_account_name} /><DetailRow label="Sender account" value={payment.sender_account_number} /><DetailRow label="Payment date" value={payment.payment_date} /><DetailRow label="Reviewer" value={payment.reviewer_name} /><DetailRow label="Rejection reason" value={payment.rejection_reason} /></Section><Section title="Payment proof" style={styles.column}>{proofUri ? <Image source={{ uri: proofUri }} style={styles.proof} resizeMode="contain" accessibilityLabel="Submitted payment proof screenshot" /> : <Text style={{ color: colors.text.secondary }}>Loading protected proof image or no proof is available.</Text>}<AdminField label="Approved amount (optional)" value={approvedAmount} onChangeText={setApprovedAmount} keyboardType="decimal-pad" placeholder={String(payment.paid_amount || payment.required_amount || '')} /></Section></View>
    <Section title="User subscription history"><Records rows={payment.history} empty="No prior history." render={(item) => <><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.action} · {item.plan_name}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{item.reason || 'No reason'} · {new Date(item.created_at).toLocaleString()}</Text></>} /></Section>
    <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel={pending?.type === 'reject' ? 'Reject proof' : 'Approve payment'} tone={pending?.type === 'reject' ? 'danger' : 'primary'} busy={approve.isPending || reject.isPending} onCancel={() => setPending(null)} onConfirm={(reason) => pending.type === 'reject' ? reject.mutateAsync(reason) : approve.mutateAsync(reason)} />
  </ScrollView>;
}
function Records({ rows = [], empty, render }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((row) => <View key={row.id} style={[styles.record, { borderBottomColor: colors.border }]}>{render(row)}</View>)}</View> : <Text style={{ color: colors.text.secondary }}>{empty}</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 320 }, proof: { width: '100%', height: 280, backgroundColor: '#EEF5F0', borderRadius: 9, marginTop: 10, marginBottom: 12 }, record: { paddingVertical: 10, borderBottomWidth: 1 } });
