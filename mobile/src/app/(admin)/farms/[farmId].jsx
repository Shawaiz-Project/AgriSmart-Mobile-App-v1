import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

export default function FarmDetail() {
  const { farmId } = useLocalSearchParams();
  const { colors } = useTheme();
  const query = useQuery({ queryKey: ['admin-farm', farmId], queryFn: () => AdminApi.farm(farmId) });
  const farm = query.data?.data;
  if (query.isLoading || query.error || !farm) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !farm} onRetry={query.refetch} /></ScrollView>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title={farm.name} subtitle={`${farm.owner_name} · ${farm.owner_email}`} actions={<StatusPill value={farm.active ? 'active' : 'inactive'} />} />
    <View style={styles.columns}>
      <Section title="Farm details" style={styles.column}>
        <DetailRow label="Owner" value={farm.owner_name} />
        <DetailRow label="Owner phone" value={farm.owner_phone} />
        <DetailRow label="Address" value={farm.address} />
        <DetailRow label="Area" value={`${Number(farm.area_acres || 0).toLocaleString()} acres`} />
        <DetailRow label="Soil type" value={farm.soil_type} />
        <DetailRow label="Irrigation" value={farm.irrigation_type} />
        <DetailRow label="Coordinates" value={farm.lat && farm.lng ? `${farm.lat}, ${farm.lng}` : 'Not recorded'} />
        <DetailRow label="Created" value={new Date(farm.created_at).toLocaleString()} />
      </Section>
      <Section title={`Crops (${farm.crops?.length || 0})`} style={styles.column}>
        <List rows={farm.crops} empty="No crops are registered for this farm." render={(crop) => <><View style={styles.listTop}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{crop.name}{crop.variety ? ` · ${crop.variety}` : ''}</Text><StatusPill value={crop.health_status} /></View><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>Harvest: {crop.expected_harvest_at ? new Date(crop.expected_harvest_at).toLocaleDateString() : 'Not set'}</Text></>} />
      </Section>
    </View>
    <Section title="Farm audit trail"><List rows={farm.audit} empty="No farm audit events." render={(item) => <><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.action}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{item.actor_name || 'System'} · {item.reason || 'No reason'} · {new Date(item.created_at).toLocaleString()}</Text></>} /></Section>
  </ScrollView>;
}
function List({ rows = [], empty, render }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((row) => <View key={row.id} style={[styles.listItem, { borderBottomColor: colors.border }]}>{render(row)}</View>)}</View> : <Text style={{ color: colors.text.secondary, marginTop: 10 }}>{empty}</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 320 }, listItem: { paddingVertical: 10, borderBottomWidth: 1 }, listTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 } });
