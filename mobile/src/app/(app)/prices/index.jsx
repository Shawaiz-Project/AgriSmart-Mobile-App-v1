import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { PricesApi } from '@/api/endpoints';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';

const money = (value) => value == null ? '—' : `PKR ${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const today = new Date().toISOString().slice(0, 10);
const initialFilters = { search: '', commodity: '', variety: '', province: '', district: '', city: '', market: '', unit: '', from: '', to: '' };

export default function PricesDashboard() {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const compact = width < 720;
  const [filters, setFilters] = useState(initialFilters);
  const [days, setDays] = useState(30);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('date');
  const [direction, setDirection] = useState('desc');
  const [chartMetric, setChartMetric] = useState('average');
  const [selectedMarkets, setSelectedMarkets] = useState([]);
  const [selectedCommodities, setSelectedCommodities] = useState([]);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const requestFilters = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([, value]) => String(value || '').trim())),
    [filters],
  );
  const latestQuery = useQuery({ queryKey: ['amis-latest', requestFilters], queryFn: () => PricesApi.latest(requestFilters) });
  const filtersQuery = useQuery({ queryKey: ['amis-filters'], queryFn: PricesApi.filters });
  const listQuery = useQuery({
    queryKey: ['amis-prices', requestFilters, page, sort, direction],
    queryFn: () => PricesApi.list({ ...requestFilters, page, limit: 20, sort, direction }),
  });
  const dashboardQuery = useQuery({
    queryKey: ['amis-dashboard', requestFilters, days],
    queryFn: () => PricesApi.dashboard({ ...requestFilters, days }),
    retry: false,
  });
  const compareQuery = useQuery({
    queryKey: ['amis-compare', requestFilters, selectedMarkets, selectedCommodities],
    queryFn: () => PricesApi.compare({
      ...requestFilters,
      markets: selectedMarkets.join(','),
      commodities: selectedCommodities.join(','),
    }),
    enabled: Boolean(dashboardQuery.data?.data && (selectedMarkets.length || selectedCommodities.length)),
  });

  const latestRows = latestQuery.data?.data || [];
  const tableRows = listQuery.data?.data || [];
  const dashboard = dashboardQuery.data?.data;
  const filterOptions = filtersQuery.data?.data || {};
  const summary = dashboard?.summary;
  const records = dashboard?.records || [];
  const fullAccessDenied = dashboardQuery.error?.kind === 'authorization';
  const pageMeta = listQuery.data?.pagination || { page, pages: 1, total: tableRows.length };
  const refreshing = latestQuery.isFetching || listQuery.isFetching || dashboardQuery.isFetching;

  const series = useMemo(() => buildTrendSeries(records), [records]);
  const marketComparison = useMemo(() => aggregateComparison(compareQuery.data?.data || records, 'market'), [compareQuery.data?.data, records]);
  const commodityComparison = useMemo(() => aggregateComparison(compareQuery.data?.data || records, 'commodity'), [compareQuery.data?.data, records]);

  const setFilter = (key, value) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  };
  const clearFilters = () => {
    setFilters(initialFilters);
    setPage(1);
    setSelectedMarkets([]);
    setSelectedCommodities([]);
  };
  const toggleSelection = (value, current, setter) => {
    if (current.includes(value)) setter(current.filter((item) => item !== value));
    else if (current.length < 4) setter([...current, value]);
  };
  const refresh = () => Promise.all([latestQuery.refetch(), listQuery.refetch(), dashboardQuery.refetch(), filtersQuery.refetch()]);

  const exportCsv = async () => {
    setExportError('');
    setExporting(true);
    try {
      const csv = await PricesApi.exportCsv(requestFilters);
      const filename = `agrismart-amis-${today}.csv`;
      if (Platform.OS === 'web') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        URL.revokeObjectURL(url);
      } else {
        const uri = `${FileSystem.cacheDirectory}${filename}`;
        await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
        if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
        await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Export AMIS prices' });
      }
    } catch (error) {
      setExportError(error.message || 'AMIS export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen title="AMIS market prices" subtitle="Reviewed Pakistan market records, trends, comparisons, and plan-controlled export" scroll={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand.primary} />}
      >
        {(latestQuery.error || listQuery.error) ? (
          <StateView error={latestQuery.error || listQuery.error} onRetry={refresh} />
        ) : null}

        <View style={[styles.filterPanel, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
          <View style={styles.filterHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Search and filters</Text>
              <Text style={{ color: colors.text.secondary, marginTop: 3 }}>All values are queried from published backend records.</Text>
            </View>
            <Button label="Clear filters" variant="ghost" onPress={clearFilters} />
          </View>
          <View style={styles.filterGrid}>
            <FilterInput label="Search" value={filters.search} onChangeText={(value) => setFilter('search', value)} colors={colors} placeholder="Commodity, variety, market, or city" wide />
            {[
              ['commodity', 'Commodity'],
              ['variety', 'Variety'],
              ['province', 'Province'],
              ['district', 'District'],
              ['city', 'City'],
              ['market', 'Market'],
              ['unit', 'Unit'],
              ['from', 'From date'],
              ['to', 'To date'],
            ].map(([key, label]) => (
              <FilterInput key={key} label={label} value={filters[key]} onChangeText={(value) => setFilter(key, value)} colors={colors} placeholder={key === 'from' || key === 'to' ? 'YYYY-MM-DD' : label} />
            ))}
          </View>
          <View style={styles.quickFilters}>
            {(filterOptions.commodity || []).slice(0, 8).map((item) => (
              <Chip key={item} label={item} active={filters.commodity === item} onPress={() => setFilter('commodity', filters.commodity === item ? '' : item)} colors={colors} />
            ))}
          </View>
        </View>

        {listQuery.data?.meta?.stale ? (
          <View style={[styles.notice, { backgroundColor: isDark ? '#342A14' : '#FFF8E8', borderColor: colors.semantic.warning }]}>
            <Ionicons name="warning-outline" size={21} color={colors.semantic.warning} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text.primary, fontWeight: '900' }}>Stale AMIS data warning</Text>
              <Text style={{ color: colors.text.secondary, marginTop: 2 }}>The latest successful synchronization is older than 48 hours.</Text>
            </View>
          </View>
        ) : null}
        <Text style={{ color: colors.text.secondary }}>
          Last synchronization: {listQuery.data?.meta?.last_synchronization ? new Date(listQuery.data.meta.last_synchronization).toLocaleString() : 'No successful synchronization recorded'}
        </Text>

        {fullAccessDenied ? (
          <View style={[styles.upgrade, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <Ionicons name="lock-closed-outline" size={30} color={colors.brand.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Advanced AMIS analytics require Premium or Pro</Text>
              <Text style={{ color: colors.text.secondary, marginTop: 4 }}>Free accounts retain the latest reviewed price list below. Premium unlocks charts and comparisons; Pro also unlocks export.</Text>
            </View>
            <Button label="View plans" onPress={() => router.push('/(app)/subscription')} />
          </View>
        ) : dashboardQuery.error ? (
          <StateView error={dashboardQuery.error} onRetry={dashboardQuery.refetch} />
        ) : dashboardQuery.isLoading ? (
          <StateView loading />
        ) : dashboard ? (
          <>
            <View style={styles.rangeRow}>
              <Text style={{ color: colors.text.primary, fontWeight: '900' }}>Trend range</Text>
              {[7, 30, 90, 365].map((value) => <Chip key={value} label={value === 365 ? '1 year' : `${value} days`} active={days === value} onPress={() => setDays(value)} colors={colors} />)}
              {dashboard.entitlement?.export ? <Button label="Export CSV" variant="secondary" loading={exporting} onPress={exportCsv} /> : null}
            </View>
            {exportError ? <Text style={{ color: colors.semantic.error }}>{exportError}</Text> : null}

            <View style={styles.summaryGrid}>
              <SummaryCard label="Latest average" value={money(summary?.latest_average_price)} colors={colors} />
              <SummaryCard label="Minimum price" value={money(summary?.minimum_price)} colors={colors} />
              <SummaryCard label="Maximum price" value={money(summary?.maximum_price)} colors={colors} />
              <SummaryCard label="Previous price" value={money(summary?.previous_price)} colors={colors} />
              <SummaryCard label="Price change" value={summary?.price_change == null ? '—' : `${summary.price_change >= 0 ? '+' : ''}${money(summary.price_change)}`} colors={colors} />
              <SummaryCard label="Percentage change" value={summary?.percentage_change == null ? '—' : `${Number(summary.percentage_change).toFixed(2)}%`} colors={colors} />
              <SummaryCard label="Highest market" value={summary?.highest_price_market ? `${summary.highest_price_market.market} · ${money(summary.highest_price_market.average)}` : '—'} colors={colors} />
              <SummaryCard label="Lowest market" value={summary?.lowest_price_market ? `${summary.lowest_price_market.market} · ${money(summary.lowest_price_market.average)}` : '—'} colors={colors} />
              <SummaryCard label="Last updated" value={summary?.last_updated ? new Date(summary.last_updated).toLocaleString() : '—'} colors={colors} />
              <SummaryCard label="Source" value={summary?.source || '—'} colors={colors} />
            </View>

            <View style={[styles.chartCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Price trends</Text>
              <Text style={{ color: colors.text.secondary, marginTop: 3 }}>Switch between seven, thirty, ninety, and 365-day real-record views above.</Text>
              <View style={styles.quickFilters}>
                {[
                  ['average', 'Average-price trend'],
                  ['minimum', 'Minimum-price trend'],
                  ['maximum', 'Maximum-price trend'],
                  ['range', 'Price-range chart'],
                  ['change', 'Percentage-change chart'],
                ].map(([key, label]) => <Chip key={key} label={label} active={chartMetric === key} onPress={() => setChartMetric(key)} colors={colors} />)}
              </View>
              <TrendChart series={series} metric={chartMetric} colors={colors} />
            </View>

            <Comparison
              title="Market comparison"
              options={filterOptions.market || []}
              selected={selectedMarkets}
              onToggle={(value) => toggleSelection(value, selectedMarkets, setSelectedMarkets)}
              data={marketComparison}
              colors={colors}
              loading={compareQuery.isFetching}
            />
            <Comparison
              title="Commodity comparison"
              options={filterOptions.commodity || []}
              selected={selectedCommodities}
              onToggle={(value) => toggleSelection(value, selectedCommodities, setSelectedCommodities)}
              data={commodityComparison}
              colors={colors}
              loading={compareQuery.isFetching}
            />

            <View style={[styles.chartCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Source documents</Text>
              {(dashboard.source_documents || []).length ? dashboard.source_documents.map((document) => (
                <View key={document.id} style={[styles.documentRow, { borderBottomColor: colors.border }]}>
                  <Ionicons name="document-text-outline" size={21} color={colors.brand.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text.primary, fontWeight: '800' }}>{document.original_filename}</Text>
                    <Text style={{ color: colors.text.secondary, marginTop: 2 }}>
                      {document.mime_type} · extraction {document.extraction_status} · confidence {document.extraction_confidence == null ? 'not available' : `${document.extraction_confidence}%`}
                    </Text>
                  </View>
                </View>
              )) : <Text style={{ color: colors.text.secondary }}>The filtered records are not linked to an uploaded source document.</Text>}
            </View>
          </>
        ) : null}

        <View style={[styles.tableCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
          <View style={styles.tableHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Published AMIS price table</Text>
              <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{Number(pageMeta.total || 0).toLocaleString()} matching records</Text>
            </View>
            <View style={styles.quickFilters}>
              {[
                ['date', 'Date'],
                ['commodity', 'Commodity'],
                ['market', 'Market'],
                ['minimum', 'Minimum'],
                ['maximum', 'Maximum'],
                ['average', 'Average'],
              ].map(([key, label]) => <Chip key={key} label={label} active={sort === key} onPress={() => { if (sort === key) setDirection((current) => current === 'asc' ? 'desc' : 'asc'); else { setSort(key); setDirection('desc'); } setPage(1); }} colors={colors} />)}
            </View>
          </View>
          <StateView loading={listQuery.isLoading} empty={!listQuery.isLoading && !tableRows.length} emptyText="No published AMIS records match these filters." onRetry={listQuery.refetch} />
          {tableRows.length ? (
            compact ? (
              <View style={styles.mobileRows}>
                {tableRows.map((row) => <PriceCard key={row.id} row={row} colors={colors} />)}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ minWidth: 1050 }}>
                  <View style={[styles.tableRow, { backgroundColor: colors.surface.background, borderBottomColor: colors.border }]}>
                    {['Date','Commodity','Variety','Market','City','Minimum','Maximum','Average','Unit','Source'].map((label) => <Text key={label} style={[styles.cell, styles.headerCell, { color: colors.text.secondary }]}>{label}</Text>)}
                  </View>
                  {tableRows.map((row) => (
                    <View key={row.id} style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                      {[row.price_date, row.commodity, row.variety || '—', row.market || '—', row.city || '—', money(row.minimum_price), money(row.maximum_price), money(row.average_price), row.unit, row.source_name].map((value, index) => <Text key={`${row.id}-${index}`} numberOfLines={2} style={[styles.cell, { color: colors.text.primary }]}>{value}</Text>)}
                    </View>
                  ))}
                </View>
              </ScrollView>
            )
          ) : null}
          <View style={styles.pagination}>
            <Button label="Previous" variant="secondary" disabled={page <= 1} onPress={() => setPage((current) => Math.max(1, current - 1))} />
            <Text style={{ color: colors.text.secondary }}>Page {pageMeta.page || page} of {Math.max(1, pageMeta.pages || 1)}</Text>
            <Button label="Next" variant="secondary" disabled={page >= Number(pageMeta.pages || 1)} onPress={() => setPage((current) => current + 1)} />
          </View>
        </View>

        {!fullAccessDenied && !dashboard && latestRows.length ? (
          <View style={styles.mobileRows}>{latestRows.map((row) => <PriceCard key={row.id} row={row} colors={colors} />)}</View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function buildTrendSeries(records) {
  const grouped = new Map();
  for (const row of records) {
    const date = String(row.price_date).slice(0, 10);
    const entry = grouped.get(date) || { date, minimum: [], maximum: [], average: [] };
    if (row.minimum_price != null) entry.minimum.push(Number(row.minimum_price));
    if (row.maximum_price != null) entry.maximum.push(Number(row.maximum_price));
    if (row.average_price != null) entry.average.push(Number(row.average_price));
    grouped.set(date, entry);
  }
  const result = [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date)).map((item) => ({
    date: item.date,
    minimum: item.minimum.length ? Math.min(...item.minimum) : null,
    maximum: item.maximum.length ? Math.max(...item.maximum) : null,
    average: item.average.length ? item.average.reduce((sum, value) => sum + value, 0) / item.average.length : null,
  }));
  return result.map((item, index) => ({
    ...item,
    change: index && result[index - 1].average ? ((item.average - result[index - 1].average) / result[index - 1].average) * 100 : 0,
  }));
}

function aggregateComparison(records, key) {
  const groups = new Map();
  for (const row of records) {
    const label = row[key];
    if (!label || row.average_price == null) continue;
    const item = groups.get(label) || { label, total: 0, count: 0 };
    item.total += Number(row.average_price); item.count += 1; groups.set(label, item);
  }
  return [...groups.values()].map((item) => ({ label: item.label, value: item.total / item.count })).sort((a, b) => b.value - a.value).slice(0, 12);
}

function FilterInput({ label, value, onChangeText, colors, placeholder, wide = false }) {
  return (
    <View style={[styles.filterField, wide && { flexBasis: 300 }]}>
      <Text style={{ color: colors.text.primary, fontSize: 12, fontWeight: '800' }}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.text.secondary} style={[styles.input, { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.background }]} />
    </View>
  );
}

function Chip({ label, active, onPress, colors }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, { borderColor: active ? colors.brand.primary : colors.border, backgroundColor: active ? colors.brand.primaryLight : colors.surface.card }]}>
      <Text style={{ color: active ? colors.brand.primary : colors.text.secondary, fontSize: 12, fontWeight: active ? '900' : '700' }}>{label}</Text>
    </Pressable>
  );
}

function SummaryCard({ label, value, colors }) {
  return (
    <View style={[styles.summaryCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
      <Text style={{ color: colors.text.secondary, fontSize: 11, textTransform: 'uppercase', fontWeight: '800' }}>{label}</Text>
      <Text style={{ color: colors.text.primary, fontSize: 18, fontWeight: '900', marginTop: 7 }}>{value}</Text>
    </View>
  );
}

function TrendChart({ series, metric, colors }) {
  const [tooltip, setTooltip] = useState(null);
  if (!series.length) return <Text style={{ color: colors.text.secondary, paddingVertical: 20 }}>No real price records exist for this period and filter selection.</Text>;
  const values = metric === 'range'
    ? series.map((item) => Number(item.maximum || 0) - Number(item.minimum || 0))
    : series.map((item) => Number(item[metric] || 0));
  const max = Math.max(...values.map(Math.abs), 1);
  const selected = tooltip == null ? null : series[tooltip];
  const selectedValue = tooltip == null ? null : values[tooltip];
  return (
    <View style={{ marginTop: 12 }}>
      <View style={[styles.chart, { borderBottomColor: colors.border }]}>
        {values.map((value, index) => (
          <Pressable
            key={`${series[index].date}-${metric}`}
            onPress={() => setTooltip(index)}
            accessibilityRole="button"
            accessibilityLabel={`${series[index].date}: ${metric} ${Number(value).toFixed(2)}`}
            style={[styles.barWrap, { height: 155 }]}
          >
            <View style={[styles.bar, { height: Math.max(5, (Math.abs(value) / max) * 142), backgroundColor: value < 0 ? colors.semantic.error : colors.brand.primary }]} />
          </Pressable>
        ))}
      </View>
      {selected ? <Text style={{ color: colors.text.primary, fontWeight: '800', marginTop: 8 }}>{selected.date} · {metric}: {metric === 'change' ? `${selectedValue.toFixed(2)}%` : money(selectedValue)}</Text> : null}
      <Text accessibilityRole="text" style={{ color: colors.text.secondary, fontSize: 12, marginTop: 6 }}>
        Accessible chart summary: {series.length} real date points from {series[0].date} to {series.at(-1).date}; highest {metric} value {metric === 'change' ? `${Math.max(...values).toFixed(2)}%` : money(Math.max(...values))}.
      </Text>
    </View>
  );
}

function Comparison({ title, options, selected, onToggle, data, colors, loading }) {
  const max = Math.max(...data.map((item) => Number(item.value || 0)), 1);
  return (
    <View style={[styles.chartCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>{title}</Text>
      <Text style={{ color: colors.text.secondary, marginTop: 3 }}>Select up to four. The backend also rejects larger comparisons.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickFilters}>
        {options.map((item) => <Chip key={item} label={item} active={selected.includes(item)} onPress={() => onToggle(item)} colors={colors} />)}
      </ScrollView>
      {loading ? <Text style={{ color: colors.text.secondary }}>Refreshing comparison…</Text> : null}
      {data.length ? data.map((item) => (
        <View key={item.label} style={styles.comparisonRow}>
          <Text numberOfLines={1} style={{ color: colors.text.primary, width: 120, fontWeight: '700' }}>{item.label}</Text>
          <View style={[styles.comparisonTrack, { backgroundColor: colors.surface.background }]}>
            <View style={[styles.comparisonBar, { width: `${Math.max(3, (item.value / max) * 100)}%`, backgroundColor: colors.brand.primary }]} />
          </View>
          <Text style={{ color: colors.text.secondary, width: 95, textAlign: 'right' }}>{money(item.value)}</Text>
        </View>
      )) : <Text style={{ color: colors.text.secondary, marginTop: 12 }}>No comparison data matches the current selection.</Text>}
    </View>
  );
}

function PriceCard({ row, colors }) {
  return (
    <View style={[styles.priceCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
      <View style={styles.filterHeader}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text.primary, fontSize: 17, fontWeight: '900' }}>{row.commodity}{row.variety ? ` · ${row.variety}` : ''}</Text>
          <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{row.market || row.city || 'Market not specified'} · {row.price_date}</Text>
        </View>
        <Text style={{ color: colors.brand.primary, fontWeight: '900' }}>{money(row.average_price)} / {row.unit}</Text>
      </View>
      <View style={styles.quickFilters}>
        <Text style={{ color: colors.text.secondary }}>Min {money(row.minimum_price)}</Text>
        <Text style={{ color: colors.text.secondary }}>Max {money(row.maximum_price)}</Text>
        <Text style={{ color: colors.text.secondary }}>{row.source_name}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 34, gap: 13 },
  filterPanel: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 11 },
  filterHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  filterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  filterField: { flexGrow: 1, flexBasis: 145, gap: 5 },
  input: { minHeight: 43, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10 },
  quickFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, alignItems: 'center' },
  chip: { minHeight: 34, borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
  notice: { borderWidth: 1, borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  upgrade: { borderWidth: 1, borderRadius: 12, padding: 15, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  rangeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  summaryCard: { flexGrow: 1, flexBasis: 160, minHeight: 94, borderWidth: 1, borderRadius: 10, padding: 12 },
  chartCard: { borderWidth: 1, borderRadius: 12, padding: 15 },
  sectionTitle: { fontSize: 19, fontWeight: '900' },
  chart: { height: 160, flexDirection: 'row', alignItems: 'flex-end', gap: 3, borderBottomWidth: 1, overflow: 'hidden' },
  barWrap: { flex: 1, minWidth: 5, maxWidth: 34, justifyContent: 'flex-end' },
  bar: { width: '100%', minWidth: 4, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  comparisonRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 8 },
  comparisonTrack: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  comparisonBar: { height: 10, borderRadius: 5 },
  documentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingVertical: 10 },
  tableCard: { borderWidth: 1, borderRadius: 12, padding: 14 },
  tableHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  tableRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  cell: { width: 105, paddingHorizontal: 7, fontSize: 12 },
  headerCell: { textTransform: 'uppercase', fontSize: 10, fontWeight: '900' },
  pagination: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 13 },
  mobileRows: { gap: 9 },
  priceCard: { borderWidth: 1, borderRadius: 10, padding: 12, gap: 9 },
});
