import React from 'react';
import { Stack } from 'expo-router';
import { AppDrawer } from '@/components/ui/AppDrawer';

export default function AppLayout() { 
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}/>
      <AppDrawer />
    </>
  ); 
}
