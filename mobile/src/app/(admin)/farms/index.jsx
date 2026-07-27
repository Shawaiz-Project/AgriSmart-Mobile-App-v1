import React from 'react';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';
export default function Farms() { return <AdminResourceScreen title="Farms management" subtitle="Farm ownership, location, area and active crop coverage." queryKey="admin-farms" queryFn={AdminApi.farms} filterDefinitions={[{key:'active',label:'Status',options:[{label:'Active',value:'true'},{label:'Inactive',value:'false'}]}]} columns={[{ key: 'name', label: 'Farm' }, { key: 'owner_name', label: 'Owner' }, { key: 'address', label: 'Location' }, { key: 'area_acres', label: 'Area (ac)' }, {key:'crop_count',label:'Crops'},{ key: 'active', label: 'Status',render:(row)=><StatusPill value={row.active?'active':'inactive'}/> }]} actions={(row)=><ActionButton label="Details" onPress={()=>router.push(`/(admin)/farms/${row.id}`)}/>} />; }
