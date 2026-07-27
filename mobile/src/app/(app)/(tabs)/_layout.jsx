import React from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

export default function TabsLayout() {
  const { colors, typography } = useTheme();

  return (
    <Tabs 
      screenOptions={{ 
        headerShown: false,
        tabBarActiveTintColor: colors.brand.primary,
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarStyle: {
          backgroundColor: colors.surface.card,
          borderTopColor: colors.border,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        }
      }}
    >
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: 'Home', 
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="home-variant-outline" color={color} size={28} /> 
        }} 
      />
      <Tabs.Screen 
        name="farms" 
        options={{ 
          title: 'Farms', 
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="leaf" color={color} size={26} /> 
        }} 
      />
      <Tabs.Screen 
        name="crops" 
        options={{ 
          title: 'Crops', 
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="barley" color={color} size={28} /> 
        }} 
      />
      <Tabs.Screen 
        name="market" 
        options={{ 
          title: 'Market', 
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="storefront-outline" color={color} size={26} /> 
        }} 
      />
      <Tabs.Screen 
        name="profile" 
        options={{ 
          title: 'Profile', 
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-outline" color={color} size={28} /> 
        }} 
      />
    </Tabs>
  );
}
