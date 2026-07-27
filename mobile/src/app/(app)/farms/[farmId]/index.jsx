import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FarmsApi, CropsApi } from '@/api/endpoints';
import { useTheme } from '@/theme/ThemeProvider';
import { FarmLocationMap } from '@/components/farms/FarmLocationMap';

export default function FarmDetailsScreen() {
  const { farmId } = useLocalSearchParams();
  const { colors, typography, shadows } = useTheme();

  const { data: farmData, isLoading: isLoadingFarm } = useQuery({
    queryKey: ['farm', farmId],
    queryFn: () => FarmsApi.get(farmId)
  });
  
  const { data: cropsData, isLoading: isLoadingCrops } = useQuery({
    queryKey: ['crops', { farmId }],
    queryFn: () => CropsApi.list({ farmId })
  });

  if (isLoadingFarm || isLoadingCrops) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.surface.background }]}>
        <ActivityIndicator size="large" color={colors.brand.primary} />
      </View>
    );
  }

  const farm = farmData?.data;
  const crops = cropsData?.data || [];

  if (!farm) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.surface.background }]}>
        <Text style={{ color: colors.text.primary }}>Farm not found</Text>
      </View>
    );
  }

  const region = (farm.lat && farm.lng) ? {
    latitude: Number(farm.lat),
    longitude: Number(farm.lng),
    latitudeDelta: 0.08,
    longitudeDelta: 0.08
  } : null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <Stack.Screen 
        options={{
          headerTitle: 'Farm Details',
          headerRight: () => (
            <TouchableOpacity onPress={() => router.push(`/(app)/farms/${farmId}/edit`)}>
              <Text style={{ color: colors.brand.primary, fontWeight: 'bold', marginRight: 16 }}>Edit</Text>
            </TouchableOpacity>
          )
        }} 
      />
      <ScrollView contentContainerStyle={styles.content}>
        {region && (
          <View style={[styles.mapWrap, { borderColor: colors.border, ...shadows.sm }]}>
            <FarmLocationMap region={region} onRegionChange={()=>{}} onSelect={()=>{}} />
          </View>
        )}
        
        <View style={[styles.card, { backgroundColor: colors.surface.paper, borderColor: colors.border, ...shadows.sm }]}>
          <Text style={[typography.h3, { color: colors.text.primary, marginBottom: 12 }]}>{farm.name}</Text>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.text.secondary} />
            <Text style={[typography.body, { color: colors.text.secondary, marginLeft: 8, flex: 1 }]}>{farm.address || 'No address provided'}</Text>
          </View>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="texture" size={20} color={colors.text.secondary} />
            <Text style={[typography.body, { color: colors.text.secondary, marginLeft: 8 }]}>{farm.area_acres} Acres</Text>
          </View>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="sprout-outline" size={20} color={colors.text.secondary} />
            <Text style={[typography.body, { color: colors.text.secondary, marginLeft: 8 }]}>Soil: {farm.soil_type || 'Unknown'}</Text>
          </View>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="water-outline" size={20} color={colors.text.secondary} />
            <Text style={[typography.body, { color: colors.text.secondary, marginLeft: 8 }]}>Irrigation: {farm.irrigation_type || 'Unknown'}</Text>
          </View>
        </View>

        <Text style={[typography.h3, { color: colors.text.primary, marginVertical: 16 }]}>Crops ({crops.length})</Text>
        
        {crops.map((crop) => (
          <View key={crop.id} style={[styles.cropCard, { backgroundColor: colors.surface.paper, borderColor: colors.border, ...shadows.sm }]}>
            <View style={styles.cropHeader}>
              <Text style={[typography.h4, { color: colors.text.primary }]}>{crop.name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: crop.health_status === 'good' ? '#e8f5e9' : crop.health_status === 'poor' ? '#ffebee' : '#fff3e0' }]}>
                <Text style={{ color: crop.health_status === 'good' ? '#2e7d32' : crop.health_status === 'poor' ? '#c62828' : '#ef6c00', fontSize: 12, fontWeight: 'bold' }}>
                  {crop.health_status.toUpperCase()}
                </Text>
              </View>
            </View>
            {crop.variety ? <Text style={[typography.caption, { color: colors.text.secondary }]}>Variety: {crop.variety}</Text> : null}
            <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 4 }]}>Sown: {crop.sown_at ? new Date(crop.sown_at).toLocaleDateString() : 'N/A'}</Text>
            {crop.expected_harvest_at ? <Text style={[typography.caption, { color: colors.text.secondary }]}>Harvest: {new Date(crop.expected_harvest_at).toLocaleDateString()}</Text> : null}
          </View>
        ))}

        {crops.length === 0 && (
          <Text style={[typography.body, { color: colors.text.secondary, textAlign: 'center', marginTop: 20 }]}>
            No crops listed for this farm.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16 },
  mapWrap: { height: 200, borderRadius: 12, overflow: 'hidden', borderWidth: 1, marginBottom: 16 },
  card: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  cropCard: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  cropHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }
});
