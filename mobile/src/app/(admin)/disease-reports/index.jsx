import React from 'react';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';
export default function DiseaseReports() { return <AdminResourceScreen title="AI disease reports" subtitle="Real crop scan reports, confidence, owner and model status." queryKey="admin-disease-reports" queryFn={AdminApi.diseaseReports} columns={[{key:'owner_name',label:'Owner'},{key:'crop_name',label:'Crop'},{key:'disease_name',label:'Finding'},{key:'confidence',label:'Confidence',render:(row)=>row.confidence != null ? `${Number(row.confidence).toFixed(1)}%` : '—'},{key:'status',label:'Status',render:(row)=><StatusPill value={row.status}/>},{key:'created_at',label:'Created',render:(row)=>new Date(row.created_at).toLocaleString()}]} />; }
