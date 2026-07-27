import React from 'react';
import { ScrollView, Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { PageHeader, Section } from '@/components/admin/AdminUI';
export default function SuperAdmin() { const q=useQuery({queryKey:['admin-super-admin'],queryFn:AdminApi.security});return <ScrollView contentContainerStyle={{padding:22,gap:14}}><PageHeader title="Super admin governance" subtitle="Role and permission visibility for privileged administrators."/><StateView loading={q.isLoading} error={q.error} onRetry={q.refetch}/>{q.data?.data?<Section title="Configured roles"><Text>{q.data.data.adminRoles?.join(' · ')}</Text><Text selectable style={{marginTop:10}}>{JSON.stringify(q.data.data.permissions,null,2)}</Text></Section>:null}</ScrollView>; }
