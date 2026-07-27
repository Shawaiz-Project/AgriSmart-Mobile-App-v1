import React from 'react';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';
export default function Crops() { return <AdminResourceScreen title="Crops management" subtitle="Crop health, farm ownership, planting and expected harvest records." queryKey="admin-crops" queryFn={AdminApi.crops} filterDefinitions={[{key:'health',label:'Health',options:['healthy','moderate','poor'] }]} columns={[{ key: 'name', label: 'Crop' }, { key: 'farm_name', label: 'Farm' }, {key:'owner_name',label:'Owner'},{ key: 'variety', label: 'Variety' }, { key: 'health_status', label: 'Health',render:(row)=><StatusPill value={row.health_status}/> }, { key: 'expected_harvest_at', label: 'Harvest',render:(row)=>row.expected_harvest_at?new Date(row.expected_harvest_at).toLocaleDateString():'—' }]} actions={(row)=><ActionButton label="Details" onPress={()=>router.push(`/(admin)/crops/${row.id}`)}/>} />; }
