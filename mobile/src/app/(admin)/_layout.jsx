import React from 'react';
import { Stack } from 'expo-router';
import { AdminShell } from '@/components/admin/AdminShell';
export default function AdminLayout() { return <AdminShell><Stack screenOptions={{ headerShown: false }} /></AdminShell>; }
