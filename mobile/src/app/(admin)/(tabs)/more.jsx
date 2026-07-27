import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AdminButton, PageHeader, Section } from '@/components/admin/AdminUI';
export default function More() { return <ScrollView contentContainerStyle={styles.content}><PageHeader title="Admin tools" subtitle="Secondary operational surfaces backed by the same permissioned APIs."/><View style={styles.grid}>{[['Analytics','/(admin)/analytics'],['Reports','/(admin)/reports'],['AI disease reports','/(admin)/disease-reports'],['Security policies','/(admin)/security'],['Super admin governance','/(admin)/super-admin'],['Content and system info','/(admin)/cms']].map(([title,href])=><Section key={href} title={title} style={styles.card}><Text style={{color:'#5D6B61',lineHeight:19}}>Open the live module for database-backed records and controls.</Text><AdminButton compact label="Open module" onPress={()=>router.push(href)} /></Section>)}</View></ScrollView>; }
const styles=StyleSheet.create({content:{padding:22,gap:14},grid:{flexDirection:'row',flexWrap:'wrap',gap:12},card:{flexGrow:1,flexBasis:280}});
