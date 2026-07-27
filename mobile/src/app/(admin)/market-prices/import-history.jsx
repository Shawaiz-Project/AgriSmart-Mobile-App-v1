import React from 'react';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';

export default function ImportHistory() {
  return <AdminResourceScreen
    title="AMIS import history"
    subtitle="Every upload, source document, validation result, publish decision and rollback."
    queryKey="admin-imports"
    queryFn={AdminApi.importBatches}
    filterDefinitions={[{key:'status',label:'Status',options:['parsing','validated','published','rolled_back','failed']},{key:'source_type',label:'Source',options:['csv','xls','xlsx','pdf','image']}]}
    columns={[{key:'id',label:'Batch ID',render:(row)=>String(row.id).slice(0,8)},{key:'original_filename',label:'Filename'},{key:'source_type',label:'Source'},{key:'admin_name',label:'Admin'},{key:'total_rows',label:'Detected'},{key:'valid_rows',label:'Valid'},{key:'invalid_rows',label:'Invalid'},{key:'duplicate_rows',label:'Duplicates'},{key:'import_status',label:'Status',render:(row)=><StatusPill value={row.import_status}/>},{key:'created_at',label:'Uploaded',render:(row)=>new Date(row.created_at).toLocaleString()}]}
    actions={(row)=><ActionButton label="Review batch" onPress={()=>router.push(`/(admin)/market-prices/import-history/${row.id}`)} />}
  />;
}
