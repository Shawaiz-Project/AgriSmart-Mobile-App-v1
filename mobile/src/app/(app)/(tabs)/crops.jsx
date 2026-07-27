import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, SafeAreaView, RefreshControl, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CropsApi } from '@/api/endpoints';
import { listOf } from '@/utils/api-data';
import { useTheme } from '@/theme/ThemeProvider';

const TABS = ['All', 'Active', 'Upcoming', 'Completed'];

export default function Crops() {
  const { colors, typography, spacing, shadows } = useTheme();
  const [activeTab, setActiveTab] = useState('All');
  
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['crops'],
    queryFn: () => CropsApi.list()
  });
  
  let items = listOf(data);
  // Optional: Add filtering logic based on activeTab if backend returns all statuses

  const getCropImage = (index) => {
    const images = [
      'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?q=80&w=300&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?q=80&w=300&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1592659762303-90081d34b277?q=80&w=300&auto=format&fit=crop',
    ];
    return images[index % images.length];
  };

  const getHealthColor = (status) => {
    if (!status) return colors.text.secondary;
    const s = status.toLowerCase();
    if (s.includes('good') || s.includes('healthy')) return colors.semantic.success;
    if (s.includes('moderate') || s.includes('fair')) return colors.semantic.warning;
    return colors.semantic.error;
  };

  const renderCrop = ({ item, index }) => {
    const healthColor = getHealthColor(item.health_status);
    
    return (
      <TouchableOpacity 
        style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}
        onPress={() => router.push(`/(app)/crops/${item.id}`)}
        activeOpacity={0.7}
      >
        <Image source={{ uri: getCropImage(index) }} style={styles.cardImage} />
        
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={[typography.h2, { color: colors.text.primary, flex: 1 }]} numberOfLines={1}>
              {item.name}
            </Text>
            <TouchableOpacity style={styles.moreButton}>
              <MaterialCommunityIcons name="dots-vertical" size={20} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
          
          <Text style={[typography.caption, { color: colors.text.secondary, marginBottom: 8 }]}>
            Planted on {new Date(item.planted_at || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
          </Text>
          
          <View style={[styles.tag, { backgroundColor: healthColor + '20' }]}>
            <View style={[styles.dot, { backgroundColor: healthColor }]} />
            <Text style={[typography.caption, { color: healthColor, fontWeight: '600' }]}>
              {item.health_status || 'Healthy'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={styles.header}>
        <Text style={[typography.h2, { color: colors.text.primary }]}>My Crops</Text>
        <TouchableOpacity 
          style={[styles.addButton, { backgroundColor: colors.brand.primary }]}
          onPress={() => router.push('/(app)/crops/new')}
        >
          <MaterialCommunityIcons name="plus" size={16} color="#FFF" />
          <Text style={[typography.label, { color: '#FFF', marginLeft: 4 }]}>Add Crop</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {TABS.map(tab => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tab,
                  isActive && [styles.tabActive, { borderBottomColor: colors.brand.primary }]
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text style={[
                  typography.label,
                  { color: isActive ? colors.brand.primary : colors.text.secondary }
                ]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => item.id}
        renderItem={renderCrop}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        ListEmptyComponent={
          !isLoading && (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="sprout-outline" size={64} color={colors.border} />
              <Text style={[typography.body, { color: colors.text.secondary, marginTop: 16 }]}>
                No crops found in this category.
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
    paddingBottom: 12,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tabsContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    marginBottom: 16,
  },
  tabsScroll: {
    paddingHorizontal: 20,
  },
  tab: {
    paddingVertical: 12,
    marginRight: 24,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#1B5E20',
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
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
});
