import React, { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, ConfirmDialog, DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (uri) => uri?.startsWith('http') ? uri : `${serverRoot}${uri}`;

export default function ListingModerationDetail() {
  const { listingId } = useLocalSearchParams();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-listing', listingId], queryFn: () => AdminApi.listing(listingId) });
  const listing = query.data?.data;
  const [pending, setPending] = useState(null);
  const mutation = useMutation({
    mutationFn: async ({ action, reason }) => {
      if (action === 'delete') return AdminApi.deleteListing(listingId, reason);
      if (action === 'restore') return AdminApi.restoreListing(listingId, reason);
      return AdminApi.moderateListing(listingId, { status: action, reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-listing', listingId] });
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
      setPending(null);
    },
  });
  const images = useMemo(() => Array.isArray(listing?.images) ? listing.images : [], [listing?.images]);
  if (query.isLoading || query.error || !listing) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !listing} onRetry={query.refetch} /></ScrollView>;
  const action = (key, title, message, tone = 'primary') => setPending({ key, title, message, tone });
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
      <PageHeader title={listing.title} subtitle={`${listing.category} · Created ${new Date(listing.created_at).toLocaleString()}`} actions={<StatusPill value={listing.deleted_at ? 'deleted' : listing.status} />} />
      <View style={styles.actions}>
        {!listing.deleted_at ? <>
          <AdminButton label="Activate" disabled={listing.status === 'active'} onPress={() => action('active', 'Activate listing?', 'This will make the listing available to buyers.')} />
          <AdminButton label="Deactivate" tone="secondary" disabled={listing.status === 'inactive'} onPress={() => action('inactive', 'Deactivate listing?', 'Buyers will no longer be able to order this listing.')} />
          <AdminButton label="Reject" tone="danger" disabled={listing.status === 'rejected'} onPress={() => action('rejected', 'Reject listing?', 'Reject the listing and record the moderation reason.', 'danger')} />
          <AdminButton label="Delete" tone="danger" onPress={() => action('delete', 'Delete listing?', 'This is a recoverable soft deletion.', 'danger')} />
        </> : <AdminButton label="Restore listing" onPress={() => action('restore', 'Restore listing?', 'The listing will return in an inactive state.')} />}
      </View>
      <View style={styles.columns}>
        <Section title="Listing images" style={styles.column}>
          {images.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.images}>{images.map((image, index) => <Image key={`${image}-${index}`} source={{ uri: absolute(image) }} style={styles.image} resizeMode="cover" accessibilityLabel={`${listing.title} image ${index + 1}`} />)}</ScrollView> : <View style={styles.noImage}><Text style={{ color: colors.text.secondary }}>No listing images were supplied.</Text></View>}
        </Section>
        <Section title="Listing information" style={styles.column}>
          <DetailRow label="Description" value={listing.description} />
          <DetailRow label="Price" value={`PKR ${Number(listing.price || 0).toLocaleString()}/${listing.unit}`} />
          <DetailRow label="Quantity" value={`${listing.quantity} ${listing.unit}`} />
          <DetailRow label="Minimum order" value={listing.minimum_order_quantity ? `${listing.minimum_order_quantity} ${listing.unit}` : 'Not configured'} />
          <DetailRow label="Location" value={listing.location} />
          <DetailRow label="Reports"><StatusPill value={`${listing.reports?.length || 0} reports`} /></DetailRow>
        </Section>
      </View>
      <View style={styles.columns}>
        <Section title="Seller" style={styles.column}>
          <DetailRow label="Name" value={listing.seller_name} />
          <DetailRow label="Email" value={listing.seller_email} />
          <DetailRow label="Phone" value={listing.seller_phone} />
          <DetailRow label="Location" value={listing.seller_address} />
          <DetailRow label="Verification"><StatusPill value={listing.seller_verified ? 'verified' : 'unverified'} /></DetailRow>
          <DetailRow label="Member since" value={new Date(listing.seller_member_since).toLocaleDateString()} />
        </Section>
        <Section title={`Reports (${listing.reports?.length || 0})`} style={styles.column}>
          <Records rows={listing.reports} empty="No reports have been submitted." render={(item) => <><View style={styles.recordTop}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.reporter_name}</Text><StatusPill value={item.status} /></View><Text style={{ color: colors.text.secondary, marginTop: 4 }}>{item.reason}</Text><Text style={{ color: colors.text.secondary, fontSize: 11, marginTop: 4 }}>{new Date(item.created_at).toLocaleString()}</Text></>} />
        </Section>
      </View>
      <Section title="Complete moderation audit trail"><Records rows={listing.audit} empty="No moderation events yet." render={(item) => <><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.action}</Text><Text style={{ color: colors.text.secondary, marginTop: 4 }}>{item.actor_name || 'System'} · {item.reason || 'No reason'} · {new Date(item.created_at).toLocaleString()}</Text></>} /></Section>
      <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel={pending?.key === 'delete' ? 'Delete listing' : pending?.key === 'rejected' ? 'Reject listing' : 'Confirm'} tone={pending?.tone} busy={mutation.isPending} onCancel={() => setPending(null)} onConfirm={(reason) => mutation.mutateAsync({ action: pending.key, reason })} />
    </ScrollView>
  );
}
function Records({ rows = [], empty, render }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((item) => <View key={item.id} style={[styles.record, { borderBottomColor: colors.border }]}>{render(item)}</View>)}</View> : <Text style={{ color: colors.text.secondary, marginTop: 10 }}>{empty}</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 320 }, images: { gap: 9, marginTop: 10 }, image: { width: 180, height: 145, borderRadius: 9, backgroundColor: '#EAF1EC' }, noImage: { minHeight: 140, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F7F5', borderRadius: 9, marginTop: 10 }, record: { paddingVertical: 10, borderBottomWidth: 1 }, recordTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 } });
