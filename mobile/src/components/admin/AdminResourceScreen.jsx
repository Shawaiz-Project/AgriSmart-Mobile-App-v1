import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { StateView } from '@/components/ui/StateView';
import { Card } from '@/components/ui/Card';
import { AdminButton, ChoiceRow, PageHeader, StatusPill } from './AdminUI';

function displayValue(row, column) {
  const raw = column.render ? column.render(row) : row?.[column.key];
  if (React.isValidElement(raw)) return raw;
  if (raw === null || raw === undefined || raw === '') return '—';
  if (typeof raw === 'boolean') return <StatusPill value={raw ? 'active' : 'inactive'} />;
  return String(raw);
}

export function AdminResourceScreen({
  title,
  subtitle,
  queryKey,
  queryFn,
  columns,
  actions,
  filters = true,
  filterDefinitions = [],
  toolbar,
  summary,
  emptyText = 'No records found.',
}) {
  const { colors, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const compact = width < 760;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [extra, setExtra] = useState({});
  const request = useMemo(() => ({ q: search.trim() || undefined, page, ...extra }), [search, page, extra]);
  const query = useQuery({ queryKey: [queryKey, request], queryFn: () => queryFn(request) });
  const rows = useMemo(() => query.data?.data || [], [query.data]);
  const total = Number(query.data?.total ?? rows.length);
  const limit = Number(query.data?.limit || 20);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const updateFilter = (key, value) => {
    setPage(1);
    setExtra((current) => ({ ...current, [key]: value || undefined }));
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={{ padding: compact ? spacing.base : spacing.lg, gap: spacing.base }}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={<>{toolbar}{<AdminButton label="Refresh" icon="refresh-outline" tone="secondary" onPress={() => query.refetch()} />}</>}
      />
      {summary ? summary(query.data?.meta, query.data) : null}
      {filters ? (
        <View style={[styles.filters, { borderColor: colors.border, backgroundColor: colors.surface.card }]}>
          <View style={[styles.search, { borderColor: colors.border }]}>
            <Ionicons name="search-outline" size={18} color={colors.text.secondary} />
            <TextInput
              value={search}
              onChangeText={(value) => { setSearch(value); setPage(1); }}
              placeholder="Search records…"
              placeholderTextColor={colors.text.secondary}
              style={{ flex: 1, color: colors.text.primary, minHeight: 40 }}
            />
            {search ? <Pressable onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={colors.text.secondary} /></Pressable> : null}
          </View>
          {filterDefinitions.map((definition) => definition.options ? (
            <ChoiceRow
              key={definition.key}
              label={definition.label}
              value={extra[definition.key] || ''}
              options={[{ label: 'All', value: '' }, ...definition.options]}
              onChange={(value) => updateFilter(definition.key, value)}
            />
          ) : (
            <View key={definition.key} style={{ flexGrow: 1, flexBasis: 150 }}>
              <Text style={[styles.filterLabel, { color: colors.text.primary }]}>{definition.label}</Text>
              <TextInput
                value={extra[definition.key] || ''}
                onChangeText={(value) => updateFilter(definition.key, value)}
                placeholder={definition.placeholder}
                placeholderTextColor={colors.text.secondary}
                style={[styles.filterInput, { borderColor: colors.border, color: colors.text.primary }]}
              />
            </View>
          ))}
        </View>
      ) : null}
      <StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !rows.length} onRetry={query.refetch} emptyText={emptyText} />
      {!query.isLoading && !query.error && rows.length ? (
        compact ? (
          <View style={styles.cards}>
            {rows.map((row) => (
              <View key={row.id || row.email || JSON.stringify(row)} style={[styles.mobileCard, { borderColor: colors.border, backgroundColor: colors.surface.card }]}>
                {columns.map((column) => (
                  <View key={column.key} style={styles.mobileRow}>
                    <Text style={[styles.mobileLabel, { color: colors.text.secondary }]}>{column.label}</Text>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>{typeof displayValue(row, column) === 'string' ? <Text style={{ color: colors.text.primary, fontWeight: '700', textAlign: 'right' }}>{displayValue(row, column)}</Text> : displayValue(row, column)}</View>
                  </View>
                ))}
                {actions ? <View style={[styles.mobileActions, { borderTopColor: colors.border }]}>{actions(row, query.refetch)}</View> : null}
              </View>
            ))}
          </View>
        ) : (
          <View style={[styles.table, { borderColor: colors.border, backgroundColor: colors.surface.card }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ minWidth: Math.max(720, columns.length * 155 + (actions ? 170 : 0)) }}>
                <View style={[styles.tr, styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface.background }]}>
                  {columns.map((column) => <Text key={column.key} style={[styles.th, { color: colors.text.secondary }]}>{column.label}</Text>)}
                  {actions ? <Text style={[styles.th, { color: colors.text.secondary, width: 165 }]}>Actions</Text> : null}
                </View>
                {rows.map((row) => (
                  <View key={row.id || row.email || JSON.stringify(row)} style={[styles.tr, { borderBottomColor: colors.border }]}>
                    {columns.map((column) => (
                      <View key={column.key} style={styles.td}>
                        {typeof displayValue(row, column) === 'string'
                          ? <Text numberOfLines={2} style={{ color: colors.text.primary, fontSize: 13 }}>{displayValue(row, column)}</Text>
                          : displayValue(row, column)}
                      </View>
                    ))}
                    {actions ? <View style={[styles.actionCell, { width: 165 }]}>{actions(row, query.refetch)}</View> : null}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )
      ) : null}
      {total > limit ? (
        <View style={styles.pagination}>
          <AdminButton compact label="Previous" tone="secondary" disabled={page <= 1} onPress={() => setPage((value) => Math.max(1, value - 1))} />
          <Text style={{ color: colors.text.secondary }}>Page {page} of {totalPages} · {total.toLocaleString()} records</Text>
          <AdminButton compact label="Next" tone="secondary" disabled={page >= totalPages} onPress={() => setPage((value) => Math.min(totalPages, value + 1))} />
        </View>
      ) : null}
      {query.isFetching && !query.isLoading ? <ActivityIndicator color={colors.brand.primary} /> : null}
    </ScrollView>
  );
}

export function ActionButton({ label, onPress, tone = 'secondary' }) {
  return <AdminButton label={label} onPress={onPress} tone={tone} compact />;
}

export { Card };

const styles = StyleSheet.create({
  filters: { borderWidth: 1, borderRadius: 10, padding: 12, gap: 10 },
  search: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 220 },
  filterLabel: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  filterInput: { minHeight: 40, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10 },
  table: { borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  tr: { minHeight: 58, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, paddingHorizontal: 10 },
  header: { minHeight: 42, backgroundColor: '#F7FAF8' },
  th: { width: 155, fontSize: 10.5, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.45 },
  td: { width: 155, paddingRight: 10 },
  actionCell: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cards: { gap: 10 },
  mobileCard: { borderWidth: 1, borderRadius: 10, padding: 13, gap: 4 },
  mobileRow: { minHeight: 37, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  mobileLabel: { fontSize: 11, textTransform: 'uppercase', fontWeight: '800', letterSpacing: 0.35 },
  mobileActions: { marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E5ECE7', flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
});
