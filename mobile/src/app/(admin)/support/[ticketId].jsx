import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { AdminButton, AdminField, ChoiceRow, ConfirmDialog, DetailRow, PageHeader, Section, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

export default function TicketDetail() {
  const { ticketId } = useLocalSearchParams();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-ticket', ticketId], queryFn: () => AdminApi.ticket(ticketId) });
  const ticket = query.data?.data;
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [pending, setPending] = useState(false);
  const update = useMutation({ mutationFn: (reason) => AdminApi.updateTicket(ticketId, { reply, status: status || undefined, priority: priority || undefined, reason }), onSuccess: () => { setReply(''); setPending(false); queryClient.invalidateQueries({ queryKey: ['admin-ticket', ticketId] }); queryClient.invalidateQueries({ queryKey: ['admin-support'] }); }, onError: (error) => Alert.alert('Could not update ticket', error.message) });
  if (query.isLoading || query.error || !ticket) return <ScrollView contentContainerStyle={{ padding: 20 }}><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !ticket} onRetry={query.refetch} /></ScrollView>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface.background }} contentContainerStyle={styles.content}>
    <PageHeader title={ticket.subject} subtitle={`${ticket.user_name} · ${ticket.email}`} actions={<StatusPill value={ticket.status} />} />
    <View style={styles.columns}><Section title="Ticket information" style={styles.column}><DetailRow label="Requester" value={`${ticket.user_name} · ${ticket.email}`} /><DetailRow label="Priority"><StatusPill value={ticket.priority} /></DetailRow><DetailRow label="Created" value={new Date(ticket.created_at).toLocaleString()} /><DetailRow label="Updated" value={new Date(ticket.updated_at).toLocaleString()} /><DetailRow label="Description" value={ticket.body || ticket.description} /></Section><Section title="Update ticket" style={styles.column}><ChoiceRow label="Status" value={status || ticket.status} options={['open','pending','resolved','closed']} onChange={setStatus} /><ChoiceRow label="Priority" value={priority || ticket.priority} options={['low','normal','high','urgent']} onChange={setPriority} /><AdminField label="Reply" value={reply} onChangeText={setReply} placeholder="Reply to the requester" multiline /><AdminButton label="Review and update" onPress={() => setPending(true)} disabled={!reply.trim() && !status && !priority} /></Section></View>
    <Section title="Conversation"><Records rows={ticket.messages} empty="No messages yet." render={(item) => <><View style={styles.messageTop}><Text style={{ color: colors.text.primary, fontWeight: '800' }}>{item.author_name} · {item.author_role}</Text><Text style={{ color: colors.text.secondary, fontSize: 11 }}>{new Date(item.created_at).toLocaleString()}</Text></View><Text style={{ color: colors.text.primary, marginTop: 5, lineHeight: 19 }}>{item.body}</Text></>} /></Section>
    <ConfirmDialog open={pending} title="Update support ticket?" message="The status, priority and reply will be saved and audited; the requester will be notified when a reply is sent." confirmLabel="Save update" busy={update.isPending} onCancel={() => setPending(false)} onConfirm={(reason) => update.mutateAsync(reason)} />
  </ScrollView>;
}
function Records({ rows = [], empty, render }) { const { colors } = useTheme(); return rows.length ? <View>{rows.map((row) => <View key={row.id} style={[styles.record, { borderBottomColor: colors.border }]}>{render(row)}</View>)}</View> : <Text style={{ color: colors.text.secondary }}>{empty}</Text>; }
const styles = StyleSheet.create({ content: { padding: 22, gap: 14 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, column: { flexGrow: 1, flexBasis: 310 }, record: { paddingVertical: 11, borderBottomWidth: 1 }, messageTop: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 } });
