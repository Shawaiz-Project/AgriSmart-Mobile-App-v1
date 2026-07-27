import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, SafeAreaView, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FarmsApi } from '@/api/endpoints';
import { listOf } from '@/utils/api-data';
import { useTheme } from '@/theme/ThemeProvider';

export default function Farms() {
  const { colors, typography, spacing, shadows } = useTheme();
  
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['farms'],
    queryFn: FarmsApi.list
  });
  
  const items = listOf(data);

  // Mock farm images based on index
  const getFarmImage = (index) => {
    const images = [
      'https://images.unsplash.com/photo-1592982537447-6f29910d55e0?q=80&w=300&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=300&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?q=80&w=300&auto=format&fit=crop',
    ];
    return images[index % images.length];
  };

  const renderFarm = ({ item, index }) => (
    <TouchableOpacity 
      style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}
      onPress={() => router.push(`/(app)/farms/${item.id}`)}
      activeOpacity={0.7}
    >
      <Image source={{ uri: getFarmImage(index) }} style={styles.cardImage} />
      
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text style={[typography.h2, { color: colors.text.primary, flex: 1 }]} numberOfLines={1}>
            {item.name}
          </Text>
          <TouchableOpacity style={styles.moreButton}>
            <MaterialCommunityIcons name="dots-vertical" size={20} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.locationRow}>
          <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.text.secondary} />
          <Text style={[typography.caption, { color: colors.text.secondary, marginLeft: 4 }]}>
            {item.address || 'Unknown Location'}
          </Text>
        </View>
        
        <View style={styles.detailsRow}>
          <Text style={[typography.caption, { color: colors.text.primary, fontWeight: '500' }]}>
            {item.area_acres} Acres
          </Text>
        </View>
        
        <Text style={[typography.caption, { color: colors.text.secondary }]} numberOfLines={1}>
          {item.soil_type || 'Various crops'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={styles.header}>
        <Text style={[typography.h2, { color: colors.text.primary }]}>My Farms</Text>
        <TouchableOpacity 
          style={[styles.addButton, { backgroundColor: colors.brand.primary }]}
          onPress={() => router.push('/(app)/farms/new')}
        >
          <MaterialCommunityIcons name="plus" size={16} color="#FFF" />
          <Text style={[typography.label, { color: '#FFF', marginLeft: 4 }]}>Add Farm</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => item.id}
        renderItem={renderFarm}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        ListEmptyComponent={
          !isLoading && (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="leaf-off" size={64} color={colors.border} />
              <Text style={[typography.body, { color: colors.text.secondary, marginTop: 16 }]}>
                You haven't added any farms yet.
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  listContent: {
    padding: 20,
    paddingTop: 0,
    paddingBottom: 40,
  },
  card: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardImage: {
    width: 100,
    height: '100%',
  },
  cardContent: {
    flex: 1,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  moreButton: {
    padding: 4,
    marginRight: -8,
    marginTop: -4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailsRow: {
    marginBottom: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
});
