import React from 'react';
import { router } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { AdminButton, PageHeader, Section } from '@/components/admin/AdminUI';
export default function CMS() { return <ScrollView contentContainerStyle={{padding:22,gap:14}}><PageHeader title="Content and system information" subtitle="Public content remains controlled by the existing application routes and system settings."/><Section title="Managed surfaces"><Text style={{lineHeight:20}}>Use System settings for runtime configuration, Notifications for broadcast messaging, and the public terms/privacy routes for legal content.</Text><AdminButton label="Open system settings" onPress={()=>router.push('/(admin)/settings')} /></Section></ScrollView>; }
