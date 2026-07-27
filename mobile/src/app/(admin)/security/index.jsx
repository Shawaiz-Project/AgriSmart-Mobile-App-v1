import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { StateView } from '@/components/ui/StateView';
import { PageHeader, Section } from '@/components/admin/AdminUI';
export default function Security() { const q=useQuery({queryKey:['admin-security'],queryFn:AdminApi.security});const data=q.data?.data;return <ScrollView contentContainerStyle={{padding:22,gap:14}}><PageHeader title="Security policies" subtitle="Live authentication policy and permission configuration."/><StateView loading={q.isLoading} error={q.error} onRetry={q.refetch}/>{data?<View style={{gap:12}}><Section title="Authentication"><Text>Password minimum length: {data.passwordMinLength}</Text><Text>OTP TTL: {data.otpTtlMinutes} minutes</Text></Section><Section title="Administrator roles"><Text>{data.adminRoles?.join(' · ')}</Text></Section><Section title="Permission matrix"><Text selectable>{JSON.stringify(data.permissions,null,2)}</Text></Section></View>:null}</ScrollView>; }
