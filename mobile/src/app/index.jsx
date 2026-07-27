import React from 'react';
import { Redirect } from 'expo-router';
import { ActivityIndicator, SafeAreaView, Text, View } from 'react-native';
import { useAuthStore } from '@/store/auth';
export default function Index() { const { status, user, hasSeenOnboarding } = useAuthStore(); if (status === 'booting')
    return <SafeAreaView style={{ flex: 1, backgroundColor: '#F7FAF8' }}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}><ActivityIndicator size="large" color="#1E7A4C" /><Text style={{ color: '#476255' }}>Starting AgriSmart…</Text></View></SafeAreaView>; if (!hasSeenOnboarding) return <Redirect href='/(public)/splash'/>; if (status !== 'authenticated' || !user)
    return <Redirect href='/(public)/login'/>; const isAdmin = ['admin', 'super_admin', 'moderator', 'support', 'analyst'].includes(user.role); return <Redirect href={isAdmin ? '/(admin)/(tabs)' : '/(app)/(tabs)'}/>; }
