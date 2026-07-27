import React from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MarketApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';

const fallbackImage = require('../../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;

export default function MyListings() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['my-listings'], queryFn: MarketApi.mine });
  const remove = useMutation({
    mutationFn: (id) => MarketApi.remove(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['my-listings'] }); queryClient.invalidateQueries({ queryKey: ['marketplace'] }); },
    onError: (error) => Alert.alert('Could not delete listing', error.message || 'Please try again.'),
  });
  const rows = query.data?.data || [];
  const confirmDelete = (listing) => Alert.alert('Delete listing?', `Remove “${listing.title}” from the marketplace? An administrator can restore it when required.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(listing.id) },
  ]);
  return <Screen title="My listings" subtitle="Edit or remove marketplace listings you created">
    <Button label="Create listing" onPress={() => router.push('/(app)/marketplace/create')} />
    <StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !rows.length} emptyText="You have not created any marketplace listings yet." onRetry={query.refetch} />
    <ScrollView contentContainerStyle={styles.rows}>
      {rows.map((listing) => <View key={listing.id} style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
        <Image source={absolute(listing.images?.[0]) ? { uri: absolute(listing.images[0]) } : fallbackImage} style={[styles.image, { backgroundColor: colors.surface.background }]} resizeMode={listing.images?.[0] ? 'cover' : 'contain'} accessibilityLabel={`${listing.title} image`} />
        <View style={{ flex: 1, gap: 4 }}><Text style={{ color: colors.text.primary, fontSize: 17, fontWeight: '900' }}>{listing.title}</Text><Text style={{ color: colors.brand.primary, fontWeight: '900' }}>PKR {Number(listing.price || 0).toLocaleString()} / {listing.unit}</Text><Text style={{ color: colors.text.secondary }}>{listing.quantity} available · {listing.status}</Text><View style={styles.actions}><Button label="Edit" variant="secondary" onPress={() => router.push(`/(app)/marketplace/${listing.id}/edit`)} /><Button label={remove.isPending ? 'Deleting…' : 'Delete'} variant="ghost" disabled={remove.isPending} onPress={() => confirmDelete(listing)} /></View></View>
      </View>)}
    </ScrollView>
  </Screen>;
}
const styles = StyleSheet.create({ rows: { gap: 10 }, card: { borderWidth: 1, borderRadius: 11, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 12 }, image: { width: 84, height: 70, borderRadius: 8 }, actions: { flexDirection: 'row', gap: 8, marginTop: 6 } });
