import React from 'react';
import { Text, View } from 'react-native';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen } from '@/components/admin/AdminResourceScreen';
import { Section, StatusPill } from '@/components/admin/AdminUI';

export default function AIUsage() {
  return <AdminResourceScreen
    title="AI usage monitoring"
    subtitle="Backend-enforced scan usage, plan entitlement and status by user. Counts cannot be bypassed from the client."
    queryKey="admin-ai-usage"
    queryFn={AdminApi.aiUsage}
    filterDefinitions={[{key:'status',label:'Status',options:['pending','success','failed','rejected']},{key:'from',label:'From',placeholder:'YYYY-MM-DD'},{key:'to',label:'To',placeholder:'YYYY-MM-DD'}]}
    summary={(meta) => meta ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Metric title="All scans" value={meta.total_scans} /><Metric title="Users" value={meta.users} /><Metric title="Today" value={meta.today} /></View> : null}
    columns={[{key:'user_name',label:'User'},{key:'plan_code',label:'Plan',render:(row)=><StatusPill value={row.plan_code || 'free'}/>},{key:'usage_date',label:'Date'},{key:'scan_count',label:'Scans',render:(row)=>row.scan_count ?? row.uses ?? 1},{key:'status',label:'Status',render:(row)=><StatusPill value={row.status}/>},{key:'created_at',label:'Created',render:(row)=>new Date(row.created_at).toLocaleString()}]}
  />;
}
function Metric({ title, value }) { return <Section title={title} style={{ flexGrow: 1, flexBasis: 150 }}><Text style={{ fontSize: 24, fontWeight: '900' }}>{Number(value || 0).toLocaleString()}</Text></Section>; }
