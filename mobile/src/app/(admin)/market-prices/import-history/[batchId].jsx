import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, AdminField, ConfirmDialog, DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

export default function ImportBatchDetail() {
  const { batchId } = useLocalSearchParams();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-import-batch', batchId], queryFn: () => AdminApi.importBatch(batchId) });
  const batch = query.data?.data;
  const [pending, setPending] = useState(null);
  const [mappingMode, setMappingMode] = useState('skip');
  const publish = useMutation({ mutationFn: () => AdminApi.publishImport(batchId, { conflict_mode: mappingMode }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-import-batch', batchId] }); setPending(null); }, onError: (error) => Alert.alert('Publish failed', error.message) });
  const rollback = useMutation({ mutationFn: (reason) => AdminApi.rollbackImport(batchId, reason), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-import-batch', batchId] }); setPending(null); }, onError: (error) => Alert.alert('Rollback failed', error.message) });
  if (query.isLoading || query.error || !batch) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !batch} onRetry={query.refetch} /></ScrollView>;
  const validRows = (batch.rows || []).filter((row) => ['valid', 'duplicate', 'conflict'].includes(row.validation_status));
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title={batch.original_filename} subtitle={`Batch ${batch.id} · Uploaded by ${batch.admin_name || 'Admin'} · ${new Date(batch.created_at).toLocaleString()}`} actions={<StatusPill value={batch.import_status} />} />
    <View style={styles.actions}>
      {['skip','replace','update'].map((mode) => <AdminButton key={mode} compact label={`Conflict: ${mode}`} tone={mappingMode === mode ? 'primary' : 'secondary'} onPress={() => setMappingMode(mode)} />)}
      <AdminButton label="Publish valid rows" disabled={!['validated','parsed','mapping'].includes(batch.import_status) || !validRows.length} onPress={() => setPending({ type: 'publish', title: 'Publish this import?', message: `${validRows.length} valid/duplicate/conflict rows will be processed using the ${mappingMode} conflict policy.` })} />
      {batch.import_status === 'published' ? <AdminButton label="Rollback" tone="danger" onPress={() => setPending({ type: 'rollback', title: 'Rollback this import?', message: 'Published records from this batch will be soft-deleted and the rollback will be audited.' })} /> : null}
    </View>
    <View style={styles.columns}>
      <Section title="Batch summary" style={styles.column}>
        <DetailRow label="Source" value={batch.source_type} /><DetailRow label="Detected" value={batch.total_rows} /><DetailRow label="Valid" value={batch.valid_rows} /><DetailRow label="Invalid" value={batch.invalid_rows} /><DetailRow label="Duplicates/conflicts" value={batch.duplicate_rows} /><DetailRow label="Error report" value={batch.error_log || 'None'} />
      </Section>
      <Section title="Source documents" style={styles.column}><Records rows={batch.source_documents} empty="No source document metadata." render={(item) => <><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.original_filename}</Text><Text style={{ color: colors.text.secondary, fontSize: 12, marginTop: 4 }}>{item.mime_type} · Confidence: {item.extraction_confidence == null ? 'Not applicable' : `${item.extraction_confidence}%`} · {item.extraction_status}</Text></>} /></Section>
    </View>
    <Section title={`Row preview (${batch.rows?.length || 0})`} subtitle="Original input, normalized values, validation, duplicate and conflict state.">
      <View style={styles.previewHeader}><Text style={styles.previewCell}>Row</Text><Text style={styles.previewCell}>Status</Text><Text style={[styles.previewCell, { flex: 2 }]}>Original</Text><Text style={[styles.previewCell, { flex: 2 }]}>Normalized</Text><Text style={[styles.previewCell, { flex: 2 }]}>Errors</Text></View>
      {(batch.rows || []).slice(0, 100).map((row) => <View key={row.id} style={styles.previewRow}><Text style={styles.previewCell}>{row.row_number}</Text><View style={styles.previewCell}><StatusPill value={row.validation_status} /></View><Text numberOfLines={3} style={[styles.previewCell, { flex: 2 }]}>{JSON.stringify(row.original_data)}</Text><Text numberOfLines={3} style={[styles.previewCell, { flex: 2 }]}>{JSON.stringify(row.normalized_data)}</Text><Text numberOfLines={3} style={[styles.previewCell, { flex: 2, color: '#B42318' }]}>{Array.isArray(row.errors) ? row.errors.join('; ') : row.errors || '—'}</Text></View>)}
    </Section>
    <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel={pending?.type === 'rollback' ? 'Rollback import' : 'Publish import'} tone={pending?.type === 'rollback' ? 'danger' : 'primary'} busy={publish.isPending || rollback.isPending} onCancel={() => setPending(null)} onConfirm={(reason) => pending.type === 'rollback' ? rollback.mutateAsync(reason) : publish.mutateAsync()} requireReason={pending?.type === 'rollback'} />
  </ScrollView>;
}
function Records({ rows = [], empty, render }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((item) => <View key={item.id} style={[styles.record, { borderBottomColor: colors.border }]}>{render(item)}</View>)}</View> : <Text style={{ color: colors.text.secondary }}>{empty}</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 300 }, record: { paddingVertical: 10, borderBottomWidth: 1 }, previewHeader: { flexDirection: 'row', minWidth: 780, paddingVertical: 9, backgroundColor: '#F2F7F3' }, previewRow: { flexDirection: 'row', minWidth: 780, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#E5ECE7' }, previewCell: { width: 90, paddingHorizontal: 7, color: '#27382D', fontSize: 11 }, });
