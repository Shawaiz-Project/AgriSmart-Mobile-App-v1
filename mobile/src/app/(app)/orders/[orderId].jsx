import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { OrdersApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/theme/ThemeProvider';

const fallbackImage = require('../../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;
const money = (value) => `PKR ${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const actionLabels = {
  confirmed: 'Accept order',
  rejected: 'Reject order',
  cancelled: 'Cancel order',
  processing: 'Mark processing',
  shipped: 'Mark shipped',
  delivered: 'Mark delivered',
  completed: 'Confirm receipt',
};

export default function OrderDetail() {
  const { orderId, created, orderNumber } = useLocalSearchParams();
  const { colors, isDark } = useTheme();
  const currentUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => OrdersApi.get(orderId),
    enabled: Boolean(orderId),
    refetchInterval: 15000,
  });
  const order = query.data?.data;
  const [pendingStatus, setPendingStatus] = useState(null);
  const [form, setForm] = useState({ reason: '', seller_note: '', courier: '', tracking_number: '' });
  const [feedback, setFeedback] = useState('');
  const mutation = useMutation({
    mutationFn: ({ status, reason, extra }) => OrdersApi.updateStatus(orderId, status, reason, extra),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['order', orderId] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
        queryClient.invalidateQueries({ queryKey: ['listing', order?.listing_id] }),
      ]);
      setFeedback('Order status updated. The other party has been notified.');
      setPendingStatus(null);
      setForm({ reason: '', seller_note: '', courier: '', tracking_number: '' });
    },
  });

  if (query.isLoading || query.error || !order) {
    return (
      <Screen title="Order detail">
        <StateView
          loading={query.isLoading}
          error={query.error}
          empty={!query.isLoading && !query.error && !order}
          emptyText="This order was not found or you are not authorized to view it."
          onRetry={query.refetch}
        />
      </Screen>
    );
  }

  const isBuyer = currentUser?.id === order.buyer_id;
  const isSeller = currentUser?.id === order.seller_id;
  const nextActions = Array.isArray(order.next_actions) ? order.next_actions : [];
  const images = Array.isArray(order.listing_images) ? order.listing_images : [];
  const requiresReason = ['cancelled', 'rejected'].includes(pendingStatus);
  const requiresTracking = pendingStatus === 'shipped';
  const actionValid = !requiresReason || form.reason.trim()
    ? !requiresTracking || (form.courier.trim() && form.tracking_number.trim())
    : false;

  const openAction = (status) => {
    if (!nextActions.includes(status)) return;
    setFeedback('');
    setPendingStatus(status);
    setForm({
      reason: '',
      seller_note: order.seller_note || '',
      courier: order.courier || '',
      tracking_number: order.tracking_number || '',
    });
  };

  const confirmAction = () => {
    if (!pendingStatus || !actionValid || mutation.isPending) return;
    mutation.mutate({
      status: pendingStatus,
      reason: form.reason.trim() || null,
      extra: {
        seller_note: form.seller_note.trim() || null,
        courier: form.courier.trim() || null,
        tracking_number: form.tracking_number.trim() || null,
      },
    });
  };

  return (
    <Screen title={order.order_number} subtitle={`Current status · ${order.status}`}>
      {created === '1' ? (
        <View style={[styles.feedback, { backgroundColor: isDark ? '#153A25' : '#EAF8EF', borderColor: colors.semantic.success }]}>
          <Ionicons name="checkmark-circle" size={24} color={colors.semantic.success} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text.primary, fontWeight: '900' }}>Order placed successfully</Text>
            <Text style={{ color: colors.text.secondary, marginTop: 2 }}>Order number {orderNumber || order.order_number}. The seller has been notified.</Text>
          </View>
        </View>
      ) : null}
      {feedback ? (
        <View style={[styles.feedback, { backgroundColor: isDark ? '#132B39' : '#EEF7FF', borderColor: colors.semantic.info }]}>
          <Ionicons name="notifications-outline" size={22} color={colors.semantic.info} />
          <Text style={{ color: colors.text.primary, flex: 1 }}>{feedback}</Text>
        </View>
      ) : null}

      <View style={styles.columns}>
        <View style={styles.main}>
          <Section title="Order information" colors={colors}>
            <View style={styles.product}>
              <Image
                source={images[0] ? { uri: absolute(images[0]) } : fallbackImage}
                style={[styles.productImage, { backgroundColor: colors.surface.background }]}
                resizeMode={images[0] ? 'cover' : 'contain'}
                accessibilityLabel={`${order.listing_title} product image`}
              />
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={{ color: colors.text.primary, fontSize: 20, fontWeight: '900' }}>{order.listing_title}</Text>
                <Pressable onPress={() => router.push(`/(app)/marketplace/${order.listing_id}`)} accessibilityRole="link">
                  <Text style={{ color: colors.brand.primary, fontWeight: '800' }}>Open listing</Text>
                </Pressable>
              </View>
            </View>
            <Detail label="Order number" value={order.order_number} colors={colors} />
            <Detail label="Quantity" value={`${order.quantity} ${order.unit}`} colors={colors} />
            <Detail label="Unit price" value={money(order.unit_price)} colors={colors} />
            <Detail label="Subtotal" value={money(order.subtotal)} colors={colors} />
            <Detail label="Delivery charge" value={money(order.delivery_charges)} colors={colors} />
            <Detail label="Grand total" value={money(order.total)} colors={colors} emphasized />
            <Detail label="Current status" value={order.status} colors={colors} />
            <Detail label="Created" value={new Date(order.created_at).toLocaleString()} colors={colors} />
            <Detail label="Last updated" value={new Date(order.updated_at).toLocaleString()} colors={colors} />
          </Section>

          <Section title="Status timeline" colors={colors}>
            {(order.timeline || []).length ? (order.timeline || []).map((item, index) => (
              <View key={item.id} style={styles.timeline}>
                <View style={styles.timelineMarker}>
                  <View style={[styles.timelineDot, { backgroundColor: colors.brand.primary }]} />
                  {index < order.timeline.length - 1 ? <View style={[styles.timelineLine, { backgroundColor: colors.border }]} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: 14 }}>
                  <Text style={{ color: colors.text.primary, fontWeight: '900', textTransform: 'capitalize' }}>{item.to_status}</Text>
                  <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{item.reason || 'Status updated'}</Text>
                  <Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 3 }}>
                    {item.changed_by_name || 'System'} · {new Date(item.created_at).toLocaleString()}
                  </Text>
                </View>
              </View>
            )) : <Text style={{ color: colors.text.secondary }}>No timeline entries are available.</Text>}
          </Section>
        </View>

        <View style={styles.side}>
          <Section title="Buyer and seller" colors={colors}>
            <Detail label="Buyer" value={`${order.buyer_name} · ${order.buyer_email}`} colors={colors} />
            <Detail label="Buyer phone" value={order.buyer_phone} colors={colors} />
            <Detail label="Seller" value={`${order.seller_name} · ${order.seller_email}`} colors={colors} />
            <Detail label="Seller phone" value={order.seller_phone} colors={colors} />
            <Text style={{ color: colors.text.secondary, marginTop: 8 }}>You are viewing this order as the {isBuyer ? 'buyer' : isSeller ? 'seller' : 'participant'}.</Text>
          </Section>

          <Section title="Shipping address" colors={colors}>
            <Text style={{ color: colors.text.primary, fontWeight: '900' }}>{order.shipping_name} · {order.shipping_phone}</Text>
            <Text style={{ color: colors.text.secondary, lineHeight: 21, marginTop: 5 }}>
              {order.shipping_address}, {order.shipping_city}, {order.shipping_district}, {order.shipping_province}
            </Text>
          </Section>

          <Section title="Notes and tracking" colors={colors}>
            <Detail label="Buyer note" value={order.buyer_note || 'No buyer note'} colors={colors} />
            <Detail label="Seller note" value={order.seller_note || 'No seller note'} colors={colors} />
            <Detail label="Courier" value={order.courier || 'Not assigned'} colors={colors} />
            <Detail label="Tracking number" value={order.tracking_number || 'Not assigned'} colors={colors} />
            {order.cancellation_reason ? <Reason label="Cancellation reason" value={order.cancellation_reason} colors={colors} /> : null}
            {order.rejection_reason ? <Reason label="Rejection reason" value={order.rejection_reason} colors={colors} /> : null}
          </Section>

          <Section title="Available next action" colors={colors}>
            {nextActions.length ? (
              <View style={styles.actions}>
                {nextActions.map((status) => (
                  <Button
                    key={status}
                    label={actionLabels[status] || status}
                    variant={['cancelled', 'rejected'].includes(status) ? 'ghost' : 'primary'}
                    onPress={() => openAction(status)}
                  />
                ))}
              </View>
            ) : (
              <Text style={{ color: colors.text.secondary }}>No action is currently available for your role and this order status.</Text>
            )}
            <Button label="Refresh status" variant="secondary" loading={query.isFetching} onPress={() => query.refetch()} />
          </Section>
        </View>
      </View>

      <Modal visible={Boolean(pendingStatus)} transparent animationType="fade" onRequestClose={() => setPendingStatus(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <View style={styles.modalTitleRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontSize: 20, fontWeight: '900' }}>{actionLabels[pendingStatus] || pendingStatus}</Text>
                <Text style={{ color: colors.text.secondary, marginTop: 3 }}>Only the server-approved transition will be submitted.</Text>
              </View>
              <Pressable onPress={() => setPendingStatus(null)} accessibilityLabel="Close action dialog">
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </Pressable>
            </View>
            {requiresReason ? (
              <Field label="Reason (required)" value={form.reason} onChangeText={(value) => setForm((current) => ({ ...current, reason: value }))} colors={colors} multiline />
            ) : (
              <Field label="Status note (optional)" value={form.reason} onChangeText={(value) => setForm((current) => ({ ...current, reason: value }))} colors={colors} multiline />
            )}
            {isSeller ? <Field label="Seller note (optional)" value={form.seller_note} onChangeText={(value) => setForm((current) => ({ ...current, seller_note: value }))} colors={colors} multiline /> : null}
            {requiresTracking ? (
              <>
                <Field label="Courier (required)" value={form.courier} onChangeText={(value) => setForm((current) => ({ ...current, courier: value }))} colors={colors} />
                <Field label="Tracking number (required)" value={form.tracking_number} onChangeText={(value) => setForm((current) => ({ ...current, tracking_number: value }))} colors={colors} />
              </>
            ) : null}
            {mutation.error ? <Text style={{ color: colors.semantic.error }}>{mutation.error.message}</Text> : null}
            <View style={styles.actions}>
              <Button label="Cancel" variant="ghost" onPress={() => setPendingStatus(null)} />
              <Button label="Confirm action" loading={mutation.isPending} disabled={!actionValid} onPress={confirmAction} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function Section({ title, children, colors }) {
  return (
    <View style={[styles.section, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
      <Text style={{ color: colors.text.primary, fontSize: 18, fontWeight: '900', marginBottom: 9 }}>{title}</Text>
      {children}
    </View>
  );
}

function Detail({ label, value, colors, emphasized = false }) {
  return (
    <View style={[styles.detail, { borderBottomColor: colors.border }]}>
      <Text style={{ color: colors.text.secondary }}>{label}</Text>
      <Text selectable style={{ color: emphasized ? colors.brand.primary : colors.text.primary, fontSize: emphasized ? 18 : 14, fontWeight: '900', textAlign: 'right', flex: 1 }}>{value ?? '—'}</Text>
    </View>
  );
}

function Reason({ label, value, colors }) {
  return (
    <View style={[styles.reason, { backgroundColor: colors.surface.background, borderColor: colors.semantic.error }]}>
      <Text style={{ color: colors.semantic.error, fontWeight: '900' }}>{label}</Text>
      <Text style={{ color: colors.text.primary, marginTop: 4 }}>{value}</Text>
    </View>
  );
}

function Field({ label, value, onChangeText, colors, multiline = false }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={{ color: colors.text.primary, fontSize: 12, fontWeight: '800' }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholder={label}
        placeholderTextColor={colors.text.secondary}
        style={[styles.input, multiline && styles.multiline, { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.background }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  feedback: { borderWidth: 1, borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 14 },
  main: { flexGrow: 2, flexBasis: 450, gap: 14 },
  side: { flexGrow: 1, flexBasis: 310, gap: 14 },
  section: { borderWidth: 1, borderRadius: 11, padding: 15 },
  product: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  productImage: { width: 110, height: 88, borderRadius: 9 },
  detail: { minHeight: 42, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 8 },
  timeline: { flexDirection: 'row', gap: 10 },
  timelineMarker: { width: 12, alignItems: 'center' },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  timelineLine: { width: 2, flex: 1, marginTop: 3 },
  reason: { borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 9 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  modalCard: { width: '100%', maxWidth: 540, borderWidth: 1, borderRadius: 13, padding: 17, gap: 12 },
  modalTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 9 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
});
