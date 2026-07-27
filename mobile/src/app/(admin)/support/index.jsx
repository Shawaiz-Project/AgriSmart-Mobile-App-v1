import React from 'react';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';

export default function Support() {
  return <AdminResourceScreen title="Support tickets" subtitle="Open, pending and resolved customer issues with assignment, replies and status history." queryKey="admin-support" queryFn={AdminApi.tickets} filterDefinitions={[{key:'status',label:'Status',options:['open','pending','resolved','closed']},{key:'priority',label:'Priority',options:['low','normal','high','urgent']}]} columns={[{key:'subject',label:'Subject'},{key:'user_name',label:'User'},{key:'status',label:'Status',render:(row)=><StatusPill value={row.status}/>},{key:'priority',label:'Priority',render:(row)=><StatusPill value={row.priority}/>},{key:'message_count',label:'Messages'},{key:'created_at',label:'Created',render:(row)=>new Date(row.created_at).toLocaleString()}]} actions={(row)=><ActionButton label="Open ticket" onPress={()=>router.push(`/(admin)/support/${row.id}`)} />} />;
}
