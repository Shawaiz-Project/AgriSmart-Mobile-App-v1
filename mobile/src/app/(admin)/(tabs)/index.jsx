import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { useTheme } from '@/theme/ThemeProvider';
import { AdminButton, MiniBarChart, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';

const statGroups = [
  {
    title: 'Users',
    keys: [
      ['total_users', 'Total users', 'people-outline'],
      ['farmers', 'Farmers', 'leaf-outline'],
      ['buyers', 'Buyers', 'cart-outline'],
      ['verified_users', 'Verified users', 'checkmark-circle-outline'],
    ],
  },
  {
    title: 'Platform activity',
    keys: [
      ['active_farms', 'Active farms', 'map-outline'],
      ['active_crops', 'Active crops', 'nutrition-outline'],
      ['marketplace_listings', 'Marketplace listings', 'storefront-outline'],
      ['active_listings', 'Active listings', 'pricetag-outline'],
      ['ai_scans_today', 'AI scans today', 'scan-outline'],
      ['amis_records', 'AMIS records', 'analytics-outline'],
    ],
  },
  {
    title: 'Orders',
    keys: [
      ['pending_orders', 'Pending orders', 'time-outline'],
      ['completed_orders', 'Completed orders', 'checkmark-done-outline'],
      ['cancelled_orders', 'Cancelled orders', 'close-circle-outline'],
      ['delivered_revenue', 'Delivered-order revenue', 'cash-outline', true],
    ],
  },
  {
    title: 'Subscriptions and support',
    keys: [
      ['pending_subscription_payments', 'Pending payments', 'wallet-outline'],
      ['active_premium', 'Active Premium', 'star-outline'],
      ['active_pro', 'Active Pro', 'diamond-outline'],
      ['free_users', 'Free users', 'person-outline'],
      ['failed_imports', 'Failed imports', 'warning-outline'],
      ['open_support_tickets', 'Open support tickets', 'help-buoy-outline'],
    ],
  },
];

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function dateRange(days) {
  const to = new Date();
  const from = new Date(to.getTime() - (days - 1) * 86400000);
  return { from: isoDate(from), to: isoDate(to) };
}

export default function AdminDashboard() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState(dateRange(30));
  const query = useQuery({
    queryKey: ['admin-dashboard', range],
    queryFn: () => AdminApi.dashboard(range),
  });
  const data = query.data?.data;
  const stats = data?.stats || {};
  const chartCards = useMemo(() => data ? [
    { title: 'Registrations', data: data.charts.users, color: '#1E7A4C' },
    { title: 'Orders created', data: data.charts.orders, color: '#E38B15' },
    { title: 'Delivered revenue', data: data.charts.revenue, color: '#4C67D7' },
  ] : [], [data]);
  const compact = width < 700;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={[styles.content, compact && { padding: 15 }]}>
      <PageHeader
        title="Admin dashboard"
        subtitle="Live platform health, commercial activity, trust signals, and operations from PostgreSQL."
        actions={<AdminButton label="Refresh" icon="refresh-outline" tone="secondary" onPress={() => query.refetch()} />}
      />
      <View style={[styles.dateFilter, { borderColor: colors.border, backgroundColor: colors.surface.card }]}>
        <View style={styles.presets}>
          {[7, 30, 90].map((days) => <AdminButton key={days} compact label={`${days} days`} tone="secondary" onPress={() => setRange(dateRange(days))} />)}
        </View>
        <View style={styles.dateInputs}>
          <View><Text style={[styles.smallLabel, { color: colors.text.secondary }]}>From</Text><TextInput value={range.from} onChangeText={(from) => setRange((current) => ({ ...current, from }))} placeholder="YYYY-MM-DD" style={[styles.dateInput, { borderColor: colors.border, color: colors.text.primary }]} /></View>
          <View><Text style={[styles.smallLabel, { color: colors.text.secondary }]}>To</Text><TextInput value={range.to} onChangeText={(to) => setRange((current) => ({ ...current, to }))} placeholder="YYYY-MM-DD" style={[styles.dateInput, { borderColor: colors.border, color: colors.text.primary }]} /></View>
        </View>
      </View>
      <StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !data} onRetry={query.refetch} />
      {data ? (
        <>
          {statGroups.map((group) => (
            <View key={group.title} style={styles.group}>
              <Text style={[styles.groupTitle, { color: colors.text.primary }]}>{group.title}</Text>
              <View style={styles.grid}>
                {group.keys.map(([key, label, icon, currency]) => (
                  <View key={key} style={[styles.stat, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
                    <View style={styles.statTop}><Text style={{ color: colors.text.secondary, fontSize: 12, flex: 1 }}>{label}</Text><View style={styles.iconBox}><Ionicons name={icon} size={17} color="#1E7A4C" /></View></View>
                    <Text style={[styles.value, { color: colors.text.primary }]}>{currency ? `PKR ${Number(stats[key] || 0).toLocaleString()}` : Number(stats[key] || 0).toLocaleString()}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
          <View style={styles.group}>
            <Text style={[styles.groupTitle, { color: colors.text.primary }]}>Database trends</Text>
            <View style={styles.chartGrid}>
              {chartCards.map((chart) => <Section key={chart.title} title={chart.title} style={styles.chartCard}><MiniBarChart data={chart.data} color={chart.color} /></Section>)}
            </View>
          </View>
          <View style={styles.feedGrid}>
            <Feed title="Recent registrations" rows={data.recent.registrations} render={(item) => `${item.name} · ${item.role}`} onPress={() => router.push('/(admin)/(tabs)/users')} />
            <Feed title="Recent orders" rows={data.recent.orders} render={(item) => `${item.order_number || item.id} · ${item.status}`} onRow={(item) => router.push(`/(admin)/orders/${item.id}`)} />
            <Feed title="Pending payment approvals" rows={data.recent.pendingPayments} render={(item) => `${item.user_name} · ${item.plan_name}`} onPress={() => router.push('/(admin)/payments')} />
            <Feed title="Recent AMIS imports" rows={data.recent.amisImports} render={(item) => `${item.original_filename || item.id} · ${item.import_status}`} onPress={() => router.push('/(admin)/market-prices/import-history')} />
            <Feed title="Recent admin activity" rows={data.recent.adminActivity} render={(item) => `${item.actor_name || 'System'} · ${item.action}`} onPress={() => router.push('/(admin)/audit-logs')} />
          </View>
          <Section title="Latest AMIS synchronization">
            {stats.latest_amis_sync ? (
              <View style={styles.syncRow}>
                <StatusPill value={stats.latest_amis_sync.status} />
                <Text style={{ color: colors.text.primary, fontWeight: '700' }}>{new Date(stats.latest_amis_sync.started_at).toLocaleString()}</Text>
                <Text style={{ color: colors.text.secondary }}>{Number(stats.latest_amis_sync.rows_upserted || 0).toLocaleString()} rows upserted</Text>
              </View>
            ) : <Text style={{ color: colors.text.secondary }}>No synchronization has been recorded.</Text>}
          </Section>
        </>
      ) : null}
    </ScrollView>
  );
}

function Feed({ title, rows = [], render, onPress, onRow }) {
  const { colors } = useTheme();
  return (
    <Section title={title} style={styles.feed}>
      {rows.length ? rows.slice(0, 7).map((row) => (
        <Pressable key={row.id} onPress={() => onRow?.(row)} style={[styles.feedRow, { borderBottomColor: colors.border }]}>
          <View style={styles.dot} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: colors.text.primary, fontSize: 13, fontWeight: '700' }}>{render(row)}</Text>
            <Text style={{ color: colors.text.secondary, fontSize: 11, marginTop: 2 }}>{new Date(row.created_at || row.upload_date).toLocaleString()}</Text>
          </View>
        </Pressable>
      )) : <Text style={{ color: colors.text.secondary }}>No records in the selected date range.</Text>}
      {onPress ? <Pressable onPress={onPress}><Text style={{ color: '#1E7A4C', fontWeight: '800', fontSize: 12, marginTop: 8 }}>Open module →</Text></Pressable> : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  content: { padding: 22, gap: 20 },
  dateFilter: { borderWidth: 1, borderRadius: 10, padding: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  presets: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  dateInputs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dateInput: { width: 132, minHeight: 38, borderWidth: 1, borderRadius: 7, paddingHorizontal: 9 },
  smallLabel: { fontSize: 10, fontWeight: '800', marginBottom: 4, textTransform: 'uppercase' },
  group: { gap: 10 },
  groupTitle: { fontSize: 16, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: 170, minHeight: 104, padding: 14, borderWidth: 1, borderRadius: 10, justifyContent: 'space-between' },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBox: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#E9F6EE', alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 23, fontWeight: '900', marginTop: 13 },
  chartGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  chartCard: { flexGrow: 1, flexBasis: 250 },
  feedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  feed: { flexGrow: 1, flexBasis: 310 },
  feedRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, paddingVertical: 7 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#1E7A4C' },
  syncRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 10 },
});
