import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, SafeAreaView, TouchableOpacity, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { FarmLocationMap } from '@/components/farms/FarmLocationMap';
import { FarmsApi } from '@/api/endpoints';
import { useTheme } from '@/theme/ThemeProvider';

const fallbackRegion = { latitude: 31.5204, longitude: 74.3587, latitudeDelta: 0.08, longitudeDelta: 0.08 };
export default function NewFarm() {
  const { colors, typography, shadows } = useTheme();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', address: '', area_acres: '', soil_type: 'Loamy', irrigation_type: 'Canal', lat: null, lng: null });
  const [region, setRegion] = useState(fallbackRegion);
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const reverse = async (latitude, longitude) => {
    setForm((prev) => ({ ...prev, lat: latitude, lng: longitude }));
    try {
      const places = await Location.reverseGeocodeAsync({ latitude, longitude });
      const place = places[0];
      const address = [place?.name, place?.district, place?.city, place?.region].filter(Boolean).join(', ');
      if (address) set('address', address);
    } catch {}
  };
  useEffect(() => {
    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') return;
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const next = { ...region, latitude: current.coords.latitude, longitude: current.coords.longitude };
        setRegion(next);
        reverse(current.coords.latitude, current.coords.longitude);
      } catch {}
    })();
  }, []);
  const searchLocation = async () => {
    if (!search.trim()) return;
    setSearching(true);
    try {
      const results = await Location.geocodeAsync(search.trim());
      if (!results.length) return Alert.alert('Location not found', 'Try a city, district, or complete address.');
      const result = results[0];
      const next = { ...region, latitude: result.latitude, longitude: result.longitude };
      setRegion(next);
      await reverse(result.latitude, result.longitude);
    } catch (error) { Alert.alert('Search failed', error.message || 'Could not search this location.'); } finally { setSearching(false); }
  };
  const m = useMutation({
    mutationFn: () => FarmsApi.create({ ...form, area_acres: Number(form.area_acres) || 0 }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['farms'] }); router.back(); },
    onError: (error) => Alert.alert('Unable to save', error.message),
  });
  return <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
    <View style={[styles.header, { borderBottomColor: colors.border }]}><TouchableOpacity onPress={() => router.back()} style={styles.backButton}><MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} /></TouchableOpacity><Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16 }]}>Add New Farm</Text></View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.formGroup}><Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Farm Name</Text><Field value={form.name} onChangeText={(value) => set('name', value)} placeholder="Enter farm name" /></View>
      <View style={styles.formGroup}><Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Search location</Text><View style={styles.searchRow}><TextInput value={search} onChangeText={setSearch} placeholder="Search city, district, or address" placeholderTextColor={colors.text.secondary} style={[styles.searchInput, { color: colors.text.primary, borderColor: colors.border }]} /><TouchableOpacity onPress={searchLocation} disabled={searching} style={styles.searchButton}><MaterialCommunityIcons name="magnify" size={22} color="#fff" /></TouchableOpacity></View><Text style={[typography.caption, { color: colors.text.secondary, marginTop: 8 }]}>You can search, tap the map, or drag the pin.</Text></View>
      <View style={[styles.mapWrap, { borderColor: colors.border, ...shadows.sm }]}>
        <FarmLocationMap
          region={region}
          onRegionChange={setRegion}
          onSelect={({ latitude, longitude }) => {
            setRegion((current) => ({ ...current, latitude, longitude }));
            reverse(latitude, longitude);
          }}
        />
      </View>
      <View style={styles.formGroup}><Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Selected address</Text><Field value={form.address} onChangeText={(value) => set('address', value)} placeholder="Select or enter an address" icon="map-marker-outline" /></View>
      <View style={styles.formGroup}><Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Total Area (Acres)</Text><Field value={form.area_acres} onChangeText={(value) => set('area_acres', value)} placeholder="Enter area" keyboardType="decimal-pad" /></View>
      <View style={styles.formGroup}><Text style={[typography.label, { color: colors.text.primary, marginBottom: 8 }]}>Soil Type</Text><Field value={form.soil_type} onChangeText={(value) => set('soil_type', value)} placeholder="Select soil type" icon="chevron-down" /></View>
    </ScrollView>
    <View style={[styles.footer, { backgroundColor: colors.surface.background, borderTopColor: colors.border }]}><Button label="Save Farm" loading={m.isPending} disabled={!form.name || !form.address} onPress={() => m.mutate()} style={{ width: '100%' }} /></View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({ container: { flex: 1 }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 }, backButton: { padding: 4, marginLeft: -4 }, content: { padding: 20, paddingBottom: 40 }, formGroup: { marginBottom: 22 }, searchRow: { flexDirection: 'row', gap: 8 }, searchInput: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14 }, searchButton: { width: 48, height: 48, backgroundColor: '#1B5E20', borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, mapWrap: { height: 240, borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 22 }, footer: { padding: 20, borderTopWidth: 1 } });
