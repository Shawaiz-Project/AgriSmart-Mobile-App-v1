import React from 'react';
import { router } from 'expo-router';
import { AdminButton, PageHeader, Section } from '@/components/admin/AdminUI';
import { ScrollView, Text } from 'react-native';
export default function Reports() { return <ScrollView contentContainerStyle={{padding:22,gap:14}}><PageHeader title="Report center" subtitle="Operational reports are available from the live admin modules."/><Section title="Available reports"><Text style={{lineHeight:20}}>Use the dashboard for date-filtered platform metrics, AMIS import history for validation/error reports, AI usage for scan activity, and audit logs for complete administrative exports.</Text><AdminButton label="Open dashboard" onPress={()=>router.push('/(admin)/(tabs)')} /><AdminButton label="Open audit logs" tone="secondary" onPress={()=>router.push('/(admin)/audit-logs')} /></Section></ScrollView>; }
