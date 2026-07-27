import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MarketApi } from '@/api/endpoints';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';

export default function EditListing() {
  const { listingId } = useLocalSearchParams(); const { colors } = useTheme(); const client = useQueryClient();
  const query = useQuery({ queryKey: ['listing', listingId], queryFn: () => MarketApi.get(listingId), enabled: Boolean(listingId) });
  const listing = query.data?.data; const [form, setForm] = useState(null);
  useEffect(() => { if (listing) setForm({ title: listing.title || '', category: listing.category || '', description: listing.description || '', price: String(listing.price || ''), unit: listing.unit || 'kg', quantity: String(listing.quantity || 0), minimum_order_quantity: String(listing.minimum_order_quantity || 1), delivery_charge: String(listing.delivery_charge || 0), location: listing.location || '', images: listing.images || [], active: Boolean(listing.active) }); }, [listing?.id]);
  const update = useMutation({ mutationFn: () => MarketApi.update(listingId, { ...form, price: Number(form.price), quantity: Number(form.quantity), minimum_order_quantity: Number(form.minimum_order_quantity), delivery_charge: Number(form.delivery_charge) }), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['listing', listingId] }); await client.invalidateQueries({ queryKey: ['my-listings'] }); Alert.alert('Listing updated', 'Your marketplace listing was saved.'); router.back(); } });
  if (query.isLoading || query.error || !form) return <Screen title="Edit listing"><StateView loading={query.isLoading} error={query.error} empty={!query.isLoading && !listing} onRetry={query.refetch} /></Screen>;
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  return <Screen title="Edit listing" subtitle="Update product, stock, price, and availability"><ScrollView contentContainerStyle={styles.content}>{[['title','Title'],['category','Category'],['description','Description'],['price','Price'],['unit','Unit'],['quantity','Available quantity'],['minimum_order_quantity','Minimum order quantity'],['delivery_charge','Delivery charge'],['location','Location']].map(([key,label]) => <View key={key} style={{gap:6}}><Text style={{color:colors.text.primary,fontSize:12,fontWeight:'800'}}>{label}</Text><TextInput value={form[key]} onChangeText={(value)=>set(key,value)} multiline={key==='description'} keyboardType={['price','quantity','minimum_order_quantity','delivery_charge'].includes(key)?'decimal-pad':'default'} placeholder={label} placeholderTextColor={colors.text.secondary} style={[styles.input,key==='description'&&styles.multiline,{color:colors.text.primary,borderColor:colors.border,backgroundColor:colors.surface.card}]} /></View>)}<View style={styles.actions}><Button label={form.active ? 'Set inactive' : 'Set active'} variant="secondary" onPress={()=>set('active',!form.active)} /><Button label="Save listing" loading={update.isPending} onPress={()=>update.mutate()} /></View>{update.error?<Text style={{color:colors.semantic.error}}>{update.error.message}</Text>:null}</ScrollView></Screen>;
}
const styles=StyleSheet.create({content:{gap:12,paddingBottom:30},input:{minHeight:46,borderWidth:1,borderRadius:8,paddingHorizontal:11,paddingVertical:9},multiline:{minHeight:100,textAlignVertical:'top'},actions:{flexDirection:'row',flexWrap:'wrap',gap:9}});
