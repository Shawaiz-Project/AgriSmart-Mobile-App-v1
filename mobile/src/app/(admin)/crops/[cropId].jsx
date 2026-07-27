import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

export default function CropDetail() {
  const { cropId } = useLocalSearchParams();
  const { colors } = useTheme();
  const query = useQuery({ queryKey: ['admin-crop', cropId], queryFn: () => AdminApi.crop(cropId) });
  const crop = query.data?.data;
  if (query.isLoading || query.error || !crop) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !crop} onRetry={query.refetch} /></ScrollView>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title={crop.name} subtitle={`${crop.farm_name} · ${crop.owner_name}`} actions={<StatusPill value={crop.health_status} />} />
    <View style={styles.columns}>
      <Section title="Crop details" style={styles.column}>
        <DetailRow label="Variety" value={crop.variety} />
        <DetailRow label="Farm" value={crop.farm_name} />
        <DetailRow label="Farm address" value={crop.farm_address} />
        <DetailRow label="Owner" value={`${crop.owner_name} · ${crop.owner_email}`} />
        <DetailRow label="Planted" value={crop.planted_at ? new Date(crop.planted_at).toLocaleDateString() : '—'} />
        <DetailRow label="Expected harvest" value={crop.expected_harvest_at ? new Date(crop.expected_harvest_at).toLocaleDateString() : '—'} />
        <DetailRow label="Area" value={crop.area_acres ? `${crop.area_acres} acres` : '—'} />
        <DetailRow label="Notes" value={crop.notes} />
      </Section>
      <Section title={`Disease scans (${crop.scans?.length || 0})`} style={styles.column}>
        <Records rows={crop.scans} empty="No AI scans are linked to this crop." render={(item) => <><View style={styles.row}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.disease_name || 'No disease detected'}</Text><StatusPill value={item.status} /></View><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{Number(item.confidence || 0).toFixed(1)}% confidence · {new Date(item.created_at).toLocaleString()}</Text></>} />
      </Section>
    </View>
    <Section title="Crop audit trail"><Records rows={crop.audit} empty="No crop audit events." render={(item) => <><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.action}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{item.actor_name || 'System'} · {item.reason || 'No reason'} · {new Date(item.created_at).toLocaleString()}</Text></>} /></Section>
  </ScrollView>;
}
function Records({ rows = [], empty, render }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((item) => <View key={item.id} style={[styles.item, { borderBottomColor: colors.border }]}>{render(item)}</View>)}</View> : <Text style={{ color: colors.text.secondary, marginTop: 10 }}>{empty}</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 320 }, item: { paddingVertical: 10, borderBottomWidth: 1 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 } });
