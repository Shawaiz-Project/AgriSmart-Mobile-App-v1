import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { AdminButton, AdminField, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

const accepted = ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export default function ImportWizard() {
  const { colors } = useTheme();
  const [file, setFile] = useState(null);
  const [mapping, setMapping] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const chooseFile = async () => {
    const selection = await DocumentPicker.getDocumentAsync({ type: accepted, copyToCacheDirectory: true, multiple: false });
    if (!selection.canceled) setFile(selection.assets[0]);
  };
  const submit = async () => {
    if (!file) return Alert.alert('Choose a source document', 'Upload CSV, XLS/XLSX, PDF, scanned PDF, JPG, PNG, WebP, screenshot, or chart image.');
    let parsedMapping = {};
    if (mapping.trim()) {
      try { parsedMapping = JSON.parse(mapping); } catch { return Alert.alert('Invalid mapping JSON', 'Use valid JSON such as {"commodity":"Commodity","average_price":"Average"}'); }
    }
    setLoading(true);
    try {
      const form = new FormData();
      if (typeof window !== 'undefined' && file.file) form.append('file', file.file, file.name);
      else if (typeof window !== 'undefined') form.append('file', await fetch(file.uri).then((response) => response.blob()), file.name);
      else form.append('file', { uri: file.uri, name: file.name, type: file.mimeType || 'application/octet-stream' });
      form.append('mapping', JSON.stringify(parsedMapping));
      const response = await AdminApi.importPrices(form);
      setResult(response.data);
      Alert.alert('Import staged', 'Rows are validated and held for explicit review before publication.');
    } catch (error) {
      Alert.alert('Import failed', error.message);
    } finally { setLoading(false); }
  };
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title="AMIS import wizard" subtitle="Upload → parse → detect headers → map → normalize → validate → preview → resolve → publish" actions={<AdminButton label="Import history" tone="secondary" icon="time-outline" onPress={() => router.push('/(admin)/market-prices/import-history')} />} />
    <View style={styles.steps}>{['Upload','Parse','Map columns','Validate','Review','Publish'].map((step, index) => <View key={step} style={styles.step}><View style={[styles.stepNumber, { backgroundColor: file ? '#1E7A4C' : index === 0 ? '#1E7A4C' : '#D8E4DB' }]}><Text style={{ color: '#fff', fontWeight: '900' }}>{index + 1}</Text></View><Text style={{ color: colors.text.secondary, fontSize: 11 }}>{step}</Text></View>)}</View>
    <Section title="1. Upload source document" subtitle="An image, scanned PDF, screenshot, chart, or graph is saved as a source document and never published automatically.">
      <View style={[styles.dropzone, { borderColor: colors.border, backgroundColor: colors.surface.background }]}>
        <Text style={{ color: colors.text.primary, fontWeight: '900', fontSize: 17 }}>{file ? file.name : 'Choose a source document'}</Text>
        <Text style={{ color: colors.text.secondary, textAlign: 'center', marginTop: 6 }}>{file ? `${file.mimeType || 'Unknown type'} · ${Math.round((file.size || 0) / 1024)} KB` : 'CSV · XLS · XLSX · PDF · JPG · JPEG · PNG · WebP'}</Text>
        <AdminButton label={file ? 'Replace file' : 'Choose file'} icon="cloud-upload-outline" onPress={chooseFile} />
      </View>
    </Section>
    <Section title="2. Column mapping" subtitle="Mapping is optional for files with recognizable headers; original values remain traceable.">
      <AdminField value={mapping} onChangeText={setMapping} placeholder='{"commodity":"Commodity","minimum_price":"Minimum","maximum_price":"Maximum","average_price":"Average","price_date":"Date","unit":"Unit"}' multiline />
    </Section>
    {result ? <Section title="3. Review result" subtitle="Open the batch to inspect every row, validation error, duplicate, conflict, confidence score, and publish options.">
      <View style={styles.resultGrid}><Result label="Status" value={<StatusPill value={result.import_status} />} /><Result label="Rows detected" value={result.total_rows} /><Result label="Valid" value={result.valid_rows} /><Result label="Invalid" value={result.invalid_rows} /><Result label="Duplicates" value={result.duplicate_rows} /><Result label="Confidence" value={result.confidence == null ? 'Not applicable' : `${Number(result.confidence).toFixed(1)}%`} /></View>
      <AdminButton label="Open batch review" onPress={() => router.push(`/(admin)/market-prices/import-history/${result.id}`)} />
    </Section> : null}
    <AdminButton label={loading ? 'Processing source...' : 'Start import review'} loading={loading} onPress={submit} disabled={loading || !file} />
    <Text style={{ color: colors.text.secondary, fontSize: 12, lineHeight: 18 }}>The server normalizes whitespace, city/market spelling, numeric values and dates; rejects negative prices and invalid ranges; and records an audit event for upload, review, publish, and rollback.</Text>
  </ScrollView>;
}
function Result({ label, value }) { const { colors } = useTheme(); return <View style={styles.result}><Text style={{ color: colors.text.secondary, fontSize: 11 }}>{label}</Text><Text style={{ color: colors.text.primary, fontSize: 16, fontWeight: '900', marginTop: 5 }}>{value}</Text></View>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, steps: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }, step: { alignItems: 'center', gap: 5, minWidth: 65 }, stepNumber: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, dropzone: { minHeight: 190, borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20 }, resultGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }, result: { flexGrow: 1, flexBasis: 125, padding: 12, backgroundColor: '#F3F8F4', borderRadius: 8 } });
