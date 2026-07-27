import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CropsApi } from '@/api/endpoints';
import { useTheme } from '@/theme/ThemeProvider';

const HEALTH_CONFIG = {
  good:     { label: 'Good',     icon: 'heart-pulse',   bg: '#e8f5e9', color: '#2e7d32' },
  moderate: { label: 'Moderate', icon: 'heart-outline', bg: '#fff3e0', color: '#ef6c00' },
  poor:     { label: 'Poor',     icon: 'heart-broken',  bg: '#ffebee', color: '#c62828' },
};

const STATUS_CONFIG = {
  active:    { label: 'Active',    icon: 'sprout',         bg: '#e8f5e9', color: '#2e7d32' },
  completed: { label: 'Completed', icon: 'check-decagram', bg: '#e3f2fd', color: '#1565c0' },
};

const TABS = ['Overview', 'Health', 'Activity'];

export default function CropDetails() {
  const { cropId } = useLocalSearchParams();
  const { colors, typography, spacing, shadows } = useTheme();
  const [activeTab, setActiveTab] = useState('Overview');

  const { data, isLoading } = useQuery({
    queryKey: ['crop', cropId],
    queryFn: () => CropsApi.get(cropId),
    enabled: !!cropId
  });

  const crop = data?.data;

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.surface.background }]}>
        <ActivityIndicator size="large" color={colors.brand.primary} />
      </View>
    );
  }

  if (!crop) {
    return (
      <View style={[styles.center, { backgroundColor: colors.surface.background }]}>
        <Text style={[typography.body, { color: colors.text.secondary }]}>Crop not found</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.brand.primary }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const getHealthColor = (status) => {
    if (!status) return colors.text.secondary;
    const s = status.toLowerCase();
    if (s.includes('good') || s.includes('healthy')) return colors.semantic.success;
    if (s.includes('moderate') || s.includes('fair')) return colors.semantic.warning;
    return colors.semantic.error;
  };

  const healthColor = getHealthColor(crop.health_status);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16, flex: 1 }]}>
          {crop.name || 'Crop Details'}
        </Text>
        <TouchableOpacity style={styles.editButton} onPress={() => router.push(`/(app)/crops/${cropId}/edit`)}>
          <MaterialCommunityIcons name="pencil" size={20} color={colors.brand.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Top Info Section */}
        <View style={styles.topSection}>
          <Image 
            source={{ uri: 'https://images.unsplash.com/photo-1592982537447-6f29910d55e0?q=80&w=600&auto=format&fit=crop' }} 
            style={styles.cropImage} 
          />
          <View style={styles.topInfo}>
            <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 4 }]}>
              {crop.name}
            </Text>
            <View style={styles.locationRow}>
              <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.text.secondary} />
              <Text style={[typography.caption, { color: colors.text.secondary, marginLeft: 4 }]}>
                {crop.farm_name || 'Green Valley Farm'}
              </Text>
            </View>
            <View style={styles.tagsRow}>
              {(() => {
                const sc = STATUS_CONFIG[crop.status] || STATUS_CONFIG.active;
                return (
                  <View style={[styles.tag, { backgroundColor: sc.bg }]}>
                    <MaterialCommunityIcons name={sc.icon} size={12} color={sc.color} style={{ marginRight: 4 }} />
                    <Text style={[typography.caption, { color: sc.color, fontWeight: '600' }]}>{sc.label}</Text>
                  </View>
                );
              })()}
              <View style={[styles.tag, { backgroundColor: healthColor + '20' }]}>
                <View style={[styles.dot, { backgroundColor: healthColor }]} />
                <Text style={[typography.caption, { color: healthColor, fontWeight: '600' }]}>
                  {crop.health_status || 'Moderate'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={[styles.tabsContainer, { borderBottomColor: colors.border }]}>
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

        {/* Tab Content */}
        <View style={styles.content}>
          {activeTab === 'Overview' && (
            <View>
              {/* Status banner */}
              {(() => {
                const sc = STATUS_CONFIG[crop.status] || STATUS_CONFIG.active;
                return (
                  <View style={[styles.statusBanner, { backgroundColor: sc.bg, borderColor: sc.color + '40' }]}>
                    <MaterialCommunityIcons name={sc.icon} size={20} color={sc.color} />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <Text style={[typography.label, { color: sc.color }]}>Crop is {sc.label}</Text>
                      {crop.status === 'completed' && crop.completed_at ? (
                        <Text style={[typography.caption, { color: sc.color + 'bb' }]}>
                          Completed on {new Date(crop.completed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })()}

              <View style={styles.grid}>
                <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                  <MaterialCommunityIcons name="calendar-month-outline" size={24} color={colors.text.secondary} />
                  <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Sown Date</Text>
                  <Text style={[typography.label, { color: colors.text.primary }]}>
                    {crop.sown_at ? new Date(crop.sown_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Not set'}
                  </Text>
                </View>
                
                <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                  <MaterialCommunityIcons name="basket-outline" size={24} color={colors.text.secondary} />
                  <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Expected Harvest</Text>
                  <Text style={[typography.label, { color: colors.text.primary }]}>
                    {crop.expected_harvest_at ? new Date(crop.expected_harvest_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Not set'}
                  </Text>
                </View>

                {crop.status === 'completed' && (
                  <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                    <MaterialCommunityIcons name="check-decagram" size={24} color="#1565c0" />
                    <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Completed On</Text>
                    <Text style={[typography.label, { color: '#1565c0' }]}>
                      {crop.completed_at ? new Date(crop.completed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Not set'}
                    </Text>
                  </View>
                )}

                <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                  <MaterialCommunityIcons name="note-text-outline" size={24} color={colors.text.secondary} />
                  <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Variety</Text>
                  <Text style={[typography.label, { color: colors.text.primary }]}>{crop.variety || 'N/A'}</Text>
                </View>
              </View>

              {crop.notes ? (
                <View style={[styles.notesCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                  <Text style={[typography.label, { color: colors.text.primary, marginBottom: 6 }]}>Notes</Text>
                  <Text style={[typography.body, { color: colors.text.secondary }]}>{crop.notes}</Text>
                </View>
              ) : null}
            </View>
          )}

          {activeTab === 'Health' && (() => {
            const hc = HEALTH_CONFIG[crop.health_status] || HEALTH_CONFIG.moderate;
            return (
              <View>
                <View style={[styles.healthCard, { backgroundColor: hc.bg, borderColor: hc.color + '40' }]}>
                  <MaterialCommunityIcons name={hc.icon} size={36} color={hc.color} />
                  <View style={{ marginLeft: 16, flex: 1 }}>
                    <Text style={[typography.h3, { color: hc.color }]}>{hc.label}</Text>
                    <Text style={[typography.caption, { color: hc.color + 'aa' }]}>Current health status</Text>
                  </View>
                </View>
                <View style={styles.grid}>
                  <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                    <MaterialCommunityIcons name="leaf" size={24} color={colors.text.secondary} />
                    <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Crop Name</Text>
                    <Text style={[typography.label, { color: colors.text.primary }]}>{crop.name}</Text>
                  </View>
                  <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                    <MaterialCommunityIcons name="dna" size={24} color={colors.text.secondary} />
                    <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Variety</Text>
                    <Text style={[typography.label, { color: colors.text.primary }]}>{crop.variety || 'N/A'}</Text>
                  </View>
                  <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                    <MaterialCommunityIcons name="map-marker-outline" size={24} color={colors.text.secondary} />
                    <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Farm</Text>
                    <Text style={[typography.label, { color: colors.text.primary }]}>{crop.farm_name || 'N/A'}</Text>
                  </View>
                  <View style={[styles.gridItem, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                    <MaterialCommunityIcons name="clock-outline" size={24} color={colors.text.secondary} />
                    <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12, marginBottom: 4 }]}>Added On</Text>
                    <Text style={[typography.label, { color: colors.text.primary }]}>{new Date(crop.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.editHealthBtn, { backgroundColor: colors.brand.primary }]}
                  onPress={() => router.push(`/(app)/crops/${cropId}/edit`)}
                >
                  <MaterialCommunityIcons name="pencil" size={16} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Update Health Status</Text>
                </TouchableOpacity>
              </View>
            );
          })()}

          {activeTab === 'Activity' && (
            <View style={styles.placeholderTab}>
              <MaterialCommunityIcons name="history" size={48} color={colors.border} />
              <Text style={[typography.body, { color: colors.text.secondary, marginTop: 16 }]}>Activity logs coming soon</Text>
            </View>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 4,
    marginLeft: -4,
  },
  editButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
  },
  topSection: {
    flexDirection: 'row',
    padding: 20,
  },
  cropImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 16,
  },
  topInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  tabsContainer: {
    borderBottomWidth: 1,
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
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  healthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  notesCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  editHealthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  placeholderTab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
});
