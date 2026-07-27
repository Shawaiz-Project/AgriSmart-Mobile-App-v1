import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { OrdersApi } from '@/api/endpoints';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { Card } from '@/components/ui/Card';
import { useTheme } from '@/theme/ThemeProvider';
function money(v) { return `PKR ${Number(v || 0).toLocaleString()}`; }
export default function Orders() {
  const { colors } = useTheme(); const [tab, setTab] = useState('buying');
  const q = useQuery({ queryKey: ['orders', tab], queryFn: () => tab === 'buying' ? OrdersApi.buying() : OrdersApi.selling() });
  const rows = q.data?.data || [];
  return <Screen title="Orders" subtitle="Buying and selling lifecycle"><View style={styles.tabs}>{['buying', 'selling'].map((item) => <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.active]}><Text style={{ color: tab === item ? '#fff' : colors.text.secondary, fontWeight: '800' }}>{item[0].toUpperCase() + item.slice(1)}</Text></Pressable>)}</View><StateView loading={q.isLoading} error={q.error} empty={!q.isLoading && !rows.length} onRetry={q.refetch} emptyText={`No ${tab} orders yet.`}/>{rows.map((row) => <Card key={row.id} title={row.listing_title || row.order_number} subtitle={`${row.order_number} · ${row.status}`} onPress={() => router.push(`/(app)/orders/${row.id}`)}><View style={styles.row}><Text style={{ color: colors.text.primary }}>{row.quantity} {row.unit} × {money(row.unit_price)}</Text><Text style={{ color: '#07552D', fontWeight: '800' }}>{money(row.total)}</Text></View></Card>)}</Screen>;
}
const styles = StyleSheet.create({ tabs: { flexDirection: 'row', gap: 8, marginBottom: 10 }, tab: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#EEF3EF' }, active: { backgroundColor: '#07552D' }, row: { flexDirection: 'row', justifyContent: 'space-between' } });
