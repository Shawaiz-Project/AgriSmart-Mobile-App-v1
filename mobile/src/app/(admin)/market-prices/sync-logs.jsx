import React from 'react';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';

export default function SyncLogs() {
  return <AdminResourceScreen title="AMIS synchronization logs" subtitle="Live source synchronization status, row counts, messages, timestamps and failures." queryKey="admin-sync-logs" queryFn={AdminApi.syncLogs} columns={[{key:'source',label:'Source'},{key:'status',label:'Status',render:(row)=><StatusPill value={row.status}/>},{key:'rows_upserted',label:'Rows upserted'},{key:'message',label:'Message'},{key:'started_at',label:'Started',render:(row)=>new Date(row.started_at).toLocaleString()},{key:'finished_at',label:'Finished',render:(row)=>row.finished_at?new Date(row.finished_at).toLocaleString():'Running'}]} />;
}
