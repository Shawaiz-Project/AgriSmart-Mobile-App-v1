import React, { useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, AdminField, AdminModal, ConfirmDialog, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { API_BASE } from '@/constants/config';
import { useTheme } from '@/theme/ThemeProvider';

const blank = { name: '', method_type: 'jazzcash', account_title: '', account_number: '', iban: '', bank_name: '', branch_name: '', instructions: '', qr_code_url: '', active: true, display_order: '0', qr: null };
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (uri) => uri?.startsWith('http') ? uri : `${serverRoot}${uri}`;

export default function PaymentMethods() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-payment-methods'], queryFn: AdminApi.paymentMethods });
  const [editing, setEditing] = useState(null);
  const [pending, setPending] = useState(null);
  const save = useMutation({
    mutationFn: async ({ data, reason }) => {
      const body = { ...data, reason };
      if (body.qr) {
        const form = new FormData();
        if (typeof window !== 'undefined') form.append('qr', await fetch(body.qr.uri).then((response) => response.blob()), body.qr.fileName || 'payment-qr.jpg');
        else form.append('qr', { uri: body.qr.uri, name: body.qr.fileName || 'payment-qr.jpg', type: body.qr.mimeType || 'image/jpeg' });
        body.qr_code_url = (await AdminApi.uploadPaymentQr(form)).data.url;
      }
      delete body.qr;
      return body.id ? AdminApi.updatePaymentMethod(body.id, body) : AdminApi.createPaymentMethod(body);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-payment-methods'] }); setEditing(null); setPending(null); },
    onError: (error) => Alert.alert('Could not save payment method', error.message),
  });
  const chooseQr = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, quality: 0.9 });
    if (!result.canceled) setEditing((current) => ({ ...current, qr: result.assets[0] }));
  };
  if (query.isLoading || query.error) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} onRetry={query.refetch} /></ScrollView>;
  const rows = query.data?.data || [];
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title="Payment methods" subtitle="Configure JazzCash, Easypaisa, bank transfer accounts, instructions, QR images, active state and display order." actions={<AdminButton label="Add method" icon="add-outline" onPress={() => setEditing({ ...blank })} />} />
    <View style={styles.grid}>{rows.map((method) => <Section key={method.id} title={method.name} subtitle={`${method.method_type} · ${method.account_title || 'Account title not set'}`} style={styles.card}><View style={styles.top}><StatusPill value={method.active ? 'active' : 'inactive'} /><Text style={{ color: colors.text.secondary }}>Display order {method.display_order}</Text></View><Text style={{ color: colors.text.primary, fontWeight: '800', marginTop: 10 }}>{method.account_number || method.iban || 'No account number configured'}</Text><Text style={{ color: colors.text.secondary, marginTop: 4 }}>{method.bank_name || ''} {method.branch_name ? `· ${method.branch_name}` : ''}</Text>{method.instructions ? <Text style={{ color: colors.text.secondary, marginTop: 7 }}>{method.instructions}</Text> : null}{method.qr_code_url ? <Image source={{ uri: absolute(method.qr_code_url) }} style={styles.qrPreview} accessibilityLabel={`${method.name} QR code`} /> : null}<View style={styles.actions}><AdminButton compact label="Edit" onPress={() => setEditing({ ...method, qr: null })} /><AdminButton compact label={method.active ? 'Deactivate' : 'Activate'} tone={method.active ? 'danger' : 'secondary'} onPress={() => setPending({ method, title: `${method.active ? 'Deactivate' : 'Activate'} payment method?`, message: 'This changes the payment options shown to subscribers.' })} /></View></Section>)}</View>
    <AdminModal open={Boolean(editing)} title={editing?.id ? 'Edit payment method' : 'Add payment method'} subtitle="Only active methods are shown to users; every account change is audited." onClose={() => setEditing(null)} footer={<><AdminButton label="Cancel" tone="ghost" onPress={() => setEditing(null)} /><AdminButton label="Save method" loading={save.isPending} disabled={save.isPending} onPress={() => setPending({ form: editing, title: 'Save payment method?', message: 'Confirm this account configuration change.' })} /></>}>
      <AdminField label="Display name" value={editing?.name} onChangeText={(value) => setEditing((current) => ({ ...current, name: value }))} placeholder="JazzCash" />
      <AdminField label="Method type" value={editing?.method_type} onChangeText={(value) => setEditing((current) => ({ ...current, method_type: value }))} placeholder="jazzcash, easypaisa, bank_transfer" />
      <AdminField label="Account title" value={editing?.account_title} onChangeText={(value) => setEditing((current) => ({ ...current, account_title: value }))} />
      <AdminField label="Account number" value={editing?.account_number} onChangeText={(value) => setEditing((current) => ({ ...current, account_number: value }))} />
      <AdminField label="IBAN" value={editing?.iban} onChangeText={(value) => setEditing((current) => ({ ...current, iban: value }))} />
      <AdminField label="Bank name" value={editing?.bank_name} onChangeText={(value) => setEditing((current) => ({ ...current, bank_name: value }))} />
      <AdminField label="Branch name" value={editing?.branch_name} onChangeText={(value) => setEditing((current) => ({ ...current, branch_name: value }))} />
      <AdminField label="Instructions" value={editing?.instructions} onChangeText={(value) => setEditing((current) => ({ ...current, instructions: value }))} multiline />
      <AdminField label="Display order" value={editing?.display_order} onChangeText={(value) => setEditing((current) => ({ ...current, display_order: value }))} keyboardType="number-pad" />
      <AdminButton compact label={editing?.active ? 'Active: Yes' : 'Active: No'} tone="secondary" onPress={() => setEditing((current) => ({ ...current, active: !current.active }))} />
      <View style={styles.qrUpload}>{editing?.qr || editing?.qr_code_url ? <Image source={{ uri: editing.qr?.uri || absolute(editing.qr_code_url) }} style={styles.qrPreview} accessibilityLabel="Payment method QR code" /> : <Text style={{ color: colors.text.secondary }}>No QR image selected</Text>}<AdminButton compact label="Upload QR image" tone="secondary" onPress={chooseQr} /></View>
    </AdminModal>
    <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel={pending?.method ? 'Update method' : 'Save method'} tone={pending?.method?.active ? 'danger' : 'primary'} busy={save.isPending} onCancel={() => setPending(null)} onConfirm={(reason) => pending.method ? save.mutateAsync({ data: { ...pending.method, active: !pending.method.active }, reason }) : save.mutateAsync({ data: pending.form, reason })} />
  </ScrollView>;
}
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, card: { flexGrow: 1, flexBasis: 320 }, top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }, qrUpload: { alignItems: 'flex-start', gap: 8, marginTop: 8 }, qrPreview: { width: 90, height: 90, borderRadius: 7, backgroundColor: '#EEF5F0' } });
