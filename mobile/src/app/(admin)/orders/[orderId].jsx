import React, { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, AdminField, ConfirmDialog, DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (uri) => uri?.startsWith('http') ? uri : `${serverRoot}${uri}`;

export default function AdminOrderDetail() {
  const { orderId } = useLocalSearchParams();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-order', orderId], queryFn: () => AdminApi.order(orderId) });
  const order = query.data?.data;
  const [note, setNote] = useState('');
  const [pending, setPending] = useState(null);
  const statusMutation = useMutation({
    mutationFn: ({ status, reason }) => AdminApi.updateOrderStatus(orderId, status, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      setPending(null);
    },
  });
  const noteMutation = useMutation({
    mutationFn: () => AdminApi.addOrderNote(orderId, note.trim()),
    onSuccess: () => {
      setNote('');
      setPending(null);
      queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
    },
  });
  const images = useMemo(() => Array.isArray(order?.listing_images) ? order.listing_images : [], [order?.listing_images]);
  if (query.isLoading || query.error || !order) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !order} onRetry={query.refetch} /></ScrollView>;
  const confirm = (reason) => pending?.type === 'note' ? noteMutation.mutateAsync() : statusMutation.mutateAsync({ status: pending.status, reason });
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
      <PageHeader title={order.order_number} subtitle={`Created ${new Date(order.created_at).toLocaleString()} · Updated ${new Date(order.updated_at).toLocaleString()}`} actions={<StatusPill value={order.status} />} />
      <View style={styles.actions}>
        {(order.next_statuses || []).map((status) => <AdminButton key={status} label={status === 'cancelled' ? 'Cancel order' : status === 'rejected' ? 'Reject order' : `Set ${status}`} tone={['cancelled', 'rejected'].includes(status) ? 'danger' : 'primary'} onPress={() => setPending({ type: 'status', status, title: `${status === 'cancelled' ? 'Cancel' : status === 'rejected' ? 'Reject' : `Move to ${status}`} order?`, message: ['cancelled', 'rejected'].includes(status) ? 'Inventory will be restored exactly once when eligible.' : `Apply the valid ${order.status} → ${status} transition.` })} />)}
        {!order.next_statuses?.length ? <Text style={{ color: colors.text.secondary }}>No further canonical status transitions are available.</Text> : null}
      </View>
      <View style={styles.columns}>
        <Section title="Order and listing" style={styles.column}>
          {images[0] ? <Image source={{ uri: absolute(images[0]) }} style={styles.productImage} resizeMode="cover" accessibilityLabel={order.listing_title} /> : null}
          <DetailRow label="Listing" value={order.listing_title} />
          <DetailRow label="Quantity" value={`${order.quantity} ${order.unit}`} />
          <DetailRow label="Unit price" value={`PKR ${Number(order.unit_price || 0).toLocaleString()}`} />
          <DetailRow label="Subtotal" value={`PKR ${Number(order.subtotal || 0).toLocaleString()}`} />
          <DetailRow label="Delivery" value={`PKR ${Number(order.delivery_charges || 0).toLocaleString()}`} />
          <DetailRow label="Grand total" value={`PKR ${Number(order.total || 0).toLocaleString()}`} />
          <DetailRow label="Current listing stock" value={`${order.listing_quantity} ${order.unit}`} />
        </Section>
        <Section title="Buyer and shipping" style={styles.column}>
          <DetailRow label="Buyer" value={order.buyer_name} />
          <DetailRow label="Buyer email" value={order.buyer_email} />
          <DetailRow label="Buyer phone" value={order.buyer_phone} />
          <DetailRow label="Recipient" value={order.shipping_name} />
          <DetailRow label="Shipping phone" value={order.shipping_phone} />
          <DetailRow label="Province" value={order.shipping_province} />
          <DetailRow label="District" value={order.shipping_district} />
          <DetailRow label="City" value={order.shipping_city} />
          <DetailRow label="Address" value={order.shipping_address} />
          <DetailRow label="Buyer note" value={order.buyer_note || order.notes} />
        </Section>
        <Section title="Seller and delivery" style={styles.column}>
          <DetailRow label="Seller" value={order.seller_name} />
          <DetailRow label="Seller email" value={order.seller_email} />
          <DetailRow label="Seller phone" value={order.seller_phone} />
          <DetailRow label="Seller note" value={order.seller_note} />
          <DetailRow label="Courier" value={order.courier} />
          <DetailRow label="Tracking number" value={order.tracking_number} />
          <DetailRow label="Cancellation reason" value={order.cancellation_reason} />
          <DetailRow label="Rejection reason" value={order.rejection_reason} />
          <DetailRow label="Inventory restored" value={order.inventory_restored_at ? new Date(order.inventory_restored_at).toLocaleString() : 'No'} />
        </Section>
      </View>
      <View style={styles.columns}>
        <Section title="Status timeline" style={styles.column}><Timeline rows={order.timeline} primary={(item) => `${item.from_status || 'created'} → ${item.to_status}`} secondary={(item) => `${item.changed_by_name || 'System'} · ${item.reason || 'No reason'} · ${new Date(item.created_at).toLocaleString()}`} /></Section>
        <Section title="Inventory events" style={styles.column}><Timeline rows={order.inventory} primary={(item) => `${item.event_type} · ${item.quantity} ${order.unit}`} secondary={(item) => `${item.actor_name || 'System'} · ${item.reason || 'No reason'} · ${new Date(item.created_at).toLocaleString()}`} /></Section>
      </View>
      <View style={styles.columns}>
        <Section title="Internal notes" style={styles.column}>
          <Timeline rows={order.internal_notes} primary={(item) => item.body} secondary={(item) => `${item.author_name} · ${new Date(item.created_at).toLocaleString()}`} />
          <View style={{ gap: 9, marginTop: 12 }}><AdminField label="New internal note" value={note} onChangeText={setNote} placeholder="Visible only to administrators" multiline /><AdminButton label="Add internal note" disabled={!note.trim()} onPress={() => setPending({ type: 'note', title: 'Add internal note?', message: 'The note becomes part of the order’s permanent administrative record.' })} /></View>
        </Section>
        <Section title="Related notifications" style={styles.column}><Timeline rows={order.notifications} primary={(item) => item.title} secondary={(item) => `${item.body || ''} · ${new Date(item.created_at).toLocaleString()}`} /></Section>
      </View>
      <Section title="Complete audit trail"><Timeline rows={order.audit} primary={(item) => item.action} secondary={(item) => `${item.actor_name || 'System'} · ${item.reason || 'No reason'} · ${new Date(item.created_at).toLocaleString()}`} /></Section>
      <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel={pending?.type === 'note' ? 'Add note' : pending?.status === 'cancelled' ? 'Cancel order' : 'Update status'} tone={['cancelled', 'rejected'].includes(pending?.status) ? 'danger' : 'primary'} requireReason={pending?.type !== 'note'} busy={statusMutation.isPending || noteMutation.isPending} onCancel={() => setPending(null)} onConfirm={confirm} />
    </ScrollView>
  );
}
function Timeline({ rows = [], primary, secondary }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((item) => <View key={item.id} style={[styles.timeline, { borderBottomColor: colors.border }]}><View style={styles.dot} /><View style={{ flex: 1 }}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{primary(item)}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 3 }}>{secondary(item)}</Text></View></View>)}</View> : <Text style={{ color: colors.text.secondary, marginTop: 10 }}>No records.</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 315 }, productImage: { width: '100%', height: 190, borderRadius: 9, backgroundColor: '#EAF1EC', marginTop: 10, marginBottom: 8 }, timeline: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderBottomWidth: 1 }, dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#1E7A4C', marginTop: 5 } });
