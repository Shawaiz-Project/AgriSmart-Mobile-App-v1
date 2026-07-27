import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button } from './Button';
import { useTheme } from '@/theme/ThemeProvider';
export function StateView({ loading, error, empty, onRetry, emptyText='No records found.' }) {
  const { colors } = useTheme();
  if (loading) return <View style={{padding:30}}><ActivityIndicator size="large"/><Text style={{textAlign:'center',marginTop:10,color:colors.text.secondary}}>Loading…</Text></View>;
  if (error) return <View style={{padding:20,gap:12}}><Text style={{textAlign:'center',color:colors.danger || '#b91c1c'}}>{error.message || 'Something went wrong.'}</Text>{onRetry?<Button label="Try again" onPress={onRetry}/>:null}</View>;
  if (empty) return <Text style={{textAlign:'center',padding:30,color:colors.text.secondary}}>{emptyText}</Text>;
  return null;
}
