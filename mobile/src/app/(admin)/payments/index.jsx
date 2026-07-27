import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { ConfirmDialog, StatusPill } from '@/components/admin/AdminUI';

function PaymentActions({ payment }) {
  const queryClient = useQueryClient();
  const [pendingAction, setPendingAction] = useState(null);
  const mutation = useMutation({
    mutationFn: ({ action, reason }) => {
      if (action === 'review') return AdminApi.reviewPayment(payment.id, { reason });
      if (action === 'approve') return AdminApi.approvePayment(payment.id, { reason });
      return AdminApi.rejectPayment(payment.id, { reason });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-payments'] }); setPendingAction(null); },
    onError: (error) => Alert.alert('Payment action failed', error.message),
  });
  const status = String(payment.status || '').toLowerCase();
  const copy = pendingAction === 'review'
    ? { title: 'Mark payment under review?', message: 'The payer will be notified that an administrator is reviewing the submitted proof.', label: 'Mark under review', tone: 'secondary' }
    : pendingAction === 'approve'
      ? { title: 'Approve payment proof?', message: 'This activates the selected subscription and creates an audit record.', label: 'Approve payment', tone: 'primary' }
      : { title: 'Reject payment proof?', message: 'The payer can submit corrected proof after receiving your required reason.', label: 'Reject proof', tone: 'danger' };
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
    <ActionButton label="Open" onPress={() => router.push(`/(admin)/payments/${payment.id}`)} />
    {status === 'pending' ? <ActionButton label="Under review" onPress={() => setPendingAction('review')} /> : null}
    {['pending', 'under_review'].includes(status) ? <ActionButton label="Approve" tone="primary" onPress={() => setPendingAction('approve')} /> : null}
    {['pending', 'under_review'].includes(status) ? <ActionButton label="Reject" tone="danger" onPress={() => setPendingAction('reject')} /> : null}
    <ConfirmDialog open={Boolean(pendingAction)} title={copy.title} message={copy.message} confirmLabel={copy.label} tone={copy.tone} busy={mutation.isPending} onCancel={() => setPendingAction(null)} onConfirm={(reason) => mutation.mutateAsync({ action: pendingAction, reason })} />
  </View>;
}

export default function Payments() {
  return <AdminResourceScreen
    title="Payment approvals"
    subtitle="Inspect the user, plan, required amount, submitted proof and approval history before activating access."
    queryKey="admin-payments"
    queryFn={AdminApi.payments}
    filterDefinitions={[{key:'status',label:'Status',options:['pending','under_review','approved','rejected']},{key:'plan',label:'Plan',options:['premium','pro']}]}
    columns={[{key:'user_name',label:'User'},{key:'plan_name',label:'Plan'},{key:'payment_method',label:'Method'},{key:'required_amount',label:'Required',render:(row)=>`PKR ${Number(row.required_amount||0).toLocaleString()}`},{key:'paid_amount',label:'Submitted',render:(row)=>`PKR ${Number(row.paid_amount||0).toLocaleString()}`},{key:'transaction_ref',label:'Transaction ID'},{key:'status',label:'Status',render:(row)=><StatusPill value={row.status}/>},{key:'created_at',label:'Submitted',render:(row)=>new Date(row.created_at).toLocaleString()}]}
    actions={(row)=><PaymentActions payment={row} />}
  />;
}
