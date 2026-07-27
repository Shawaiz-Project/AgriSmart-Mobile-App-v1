import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DashboardApi, WeatherApi, AmisApi } from '@/api/endpoints';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/theme/ThemeProvider';
import { AppHeader } from '@/components/ui/AppHeader';
import { PriceMarquee } from '@/components/ui/PriceMarquee';
import * as Location from 'expo-location';

export default function Dashboard() {
  const user = useAuthStore(s => s.user);
  const { colors, typography, spacing, shadows } = useTheme();
  
  const { data: dashData, isLoading: dashLoading, refetch: refetchDash } = useQuery({
    queryKey: ['dashboard'],
    queryFn: DashboardApi.overview,
    refetchInterval: 60000,
  });

  const [locationQuery, setLocationQuery] = useState(null);
  const [locationError, setLocationError] = useState(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') throw new Error('Location permission denied');
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!cancelled) setLocationQuery({ lat: position.coords.latitude, lng: position.coords.longitude });
      } catch (error) {
        if (!cancelled) setLocationError(error.message);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const { data: weatherData, isLoading: weatherLoading, refetch: refetchWeather } = useQuery({
    queryKey: ['weather', locationQuery],
    queryFn: () => WeatherApi.get(locationQuery),
    enabled: Boolean(locationQuery),
    refetchInterval: 60000,
  });

  const { data: pricesData, isLoading: pricesLoading, refetch: refetchPrices } = useQuery({
    queryKey: ['amis-prices'],
    queryFn: AmisApi.prices,
    refetchInterval: 60000,
  });

  const onRefresh = () => {
    refetchDash();
    refetchWeather();
    refetchPrices();
  };
  const isRefreshing = dashLoading || weatherLoading || pricesLoading;

  const userName = user?.name || 'Admin';

  // --- Dynamic Calculations ---
  
  // Crop Health %
  const cropsInfo = dashData?.data?.crops || { total: 0, good: 0 };
  const cropHealth = cropsInfo.total > 0 ? Math.round((cropsInfo.good / cropsInfo.total) * 100) : 0;
  const cropHealthText = cropHealth > 75 ? 'Good' : cropHealth > 40 ? 'Moderate' : 'Poor';
  const cropHealthColor = cropHealth > 75 ? '#4CAF50' : cropHealth > 40 ? '#FF9800' : '#F44336';

  // Soil Moisture (Estimation based on weather)
  const currentTemp = weatherData?.data?.temp_c ?? 0;
  const humidity = weatherData?.data?.humidity ?? 0;
  const soilMoisture = Math.max(10, Math.min(100, Math.round(humidity - (currentTemp > 30 ? 15 : 0))));
  const moistureText = soilMoisture > 60 ? 'High' : soilMoisture > 30 ? 'Moderate' : 'Low';

  // Weather Alert (Find next rain)
  const upcomingRain = weatherData?.data?.daily?.find(d => d.condition.toLowerCase().includes('rain'));
  const rainAlert = upcomingRain ? `Rain expected on ${upcomingRain.day}` : weatherData?.data ? 'No rain expected' : 'Location unavailable';
  const rainSubAlert = upcomingRain ? upcomingRain.condition : locationError || (weatherData?.data ? 'Good weather for farming' : 'Allow location access to load local weather');

  // Market Price Top (E.g. Maize or first item)
  const topCommodity = pricesData?.data?.[0] || { commodity: 'AMIS', minimum_price: '0', maximum_price: '0' };
  const avgPrice = Math.round((Number(topCommodity.average_price ?? ((Number(topCommodity.minimum_price) + Number(topCommodity.maximum_price)) / 2)))) || 0;

  // Risk Level
  const isExtremeWeather = currentTemp > 40 || Boolean(upcomingRain);
  const riskLevel = (isExtremeWeather || cropHealth < 50) ? 'High' : (cropHealth < 75 ? 'Moderate' : 'Low');
  const riskColor = riskLevel === 'Low' ? '#4CAF50' : riskLevel === 'Moderate' ? '#FF9800' : '#F44336';

  const renderOverviewCard = (title, value, subtitle, icon, color, progress) => (
    <View style={[styles.overviewCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
      <View style={styles.overviewHeader}>
        <Text style={[typography.caption, { color: colors.text.secondary }]}>{title}</Text>
        <MaterialCommunityIcons name={icon} size={16} color={color} />
      </View>
      <Text style={[typography.title, { color, marginVertical: 8 }]}>{value}</Text>
      {progress !== undefined && (
        <View style={[styles.progressBarBg, { backgroundColor: colors.border }]}>
          <View style={[styles.progressBarFill, { backgroundColor: color, width: `${Math.min(100, progress)}%` }]} />
        </View>
      )}
      <Text style={[typography.caption, { color: colors.text.secondary, marginTop: progress !== undefined ? 8 : 0 }]} numberOfLines={1}>
        {subtitle}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <AppHeader />
      <PriceMarquee />

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.brand.primary} />}
      >
        {/* Weather Alert Banner */}
        <View style={[styles.alertBanner, { backgroundColor: upcomingRain ? '#FF8A6515' : '#4CAF5015', borderColor: upcomingRain ? '#FF8A65' : '#4CAF50' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialCommunityIcons name={upcomingRain ? "alert-outline" : "check-circle-outline"} size={20} color={upcomingRain ? '#FF8A65' : '#4CAF50'} />
            <View style={{ marginLeft: 12 }}>
              <Text style={[typography.label, { color: upcomingRain ? '#FF8A65' : '#4CAF50' }]}>{rainAlert}</Text>
              <Text style={[typography.caption, { color: upcomingRain ? '#FF8A65' : '#4CAF50', opacity: 0.8 }]}>{rainSubAlert}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push('/(app)/weather')}>
            <Text style={[typography.caption, { color: upcomingRain ? '#FF8A65' : '#4CAF50', fontWeight: '600' }]}>View Details ></Text>
          </TouchableOpacity>
        </View>

        {/* Big Green Hero Card */}
        <View style={[styles.heroCard, { backgroundColor: colors.brand.primary }]}>
          <View style={styles.heroHeader}>
            <View>
              <Text style={[typography.h2, { color: '#FFF', fontWeight: 'bold' }]}>
                {(() => { const hour = new Date().getHours(); const period = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening'; return `${period}, ${userName} 👋`; })()}
              </Text>
              <Text style={[typography.caption, { color: 'rgba(255,255,255,0.8)', marginTop: 4 }]}>
                Here's what's happening on your farms
              </Text>
            </View>
            <View style={styles.locationBadge}>
              <MaterialCommunityIcons name="map-marker" size={14} color="#FFF" />
              <Text style={[typography.caption, { color: '#FFF', marginLeft: 4, fontWeight: '600' }]}>{weatherData?.data?.location || 'Location unavailable'}</Text>
            </View>
          </View>

          <View style={styles.heroActions}>
            <TouchableOpacity style={styles.heroActionBtn} onPress={() => router.push('/(app)/(tabs)/crops')}>
              <MaterialCommunityIcons name="sprout" size={24} color="#4CAF50" />
              <Text style={styles.heroActionText}>My Crops</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroActionBtn} onPress={() => router.push('/(app)/weather')}>
              <MaterialCommunityIcons name="weather-partly-cloudy" size={24} color="#2196F3" />
              <Text style={styles.heroActionText}>Weather</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroActionBtn} onPress={() => router.push('/(app)/(tabs)/market')}>
              <MaterialCommunityIcons name="cart-outline" size={24} color="#FF9800" />
              <Text style={styles.heroActionText}>Market</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroActionBtn} onPress={() => router.push('/(app)/scan')}>
              <MaterialCommunityIcons name="camera-iris" size={24} color="#9C27B0" />
              <Text style={styles.heroActionText}>Disease Scan</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Today's Overview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h2, { color: colors.text.primary }]}>Today's Overview</Text>
          </View>
          <View style={styles.grid2x2}>
            {renderOverviewCard('Soil Moisture', `${soilMoisture}%`, moistureText, 'water-percent', '#2196F3', soilMoisture)}
            {renderOverviewCard('Crop Health', `${cropHealth}%`, cropHealthText, 'leaf', cropHealthColor, cropHealth)}
            {renderOverviewCard(`Market (${topCommodity.commodity.split(' ')[0]})`, `Rs ${avgPrice}`, 'Average price', 'trending-up', '#FF9800')}
            {renderOverviewCard('Risk Level', riskLevel, isExtremeWeather ? 'Weather Alert' : 'All good', 'shield-check-outline', riskColor)}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 16 }]}>Quick Actions</Text>
          <View style={styles.grid2x2}>
            <TouchableOpacity style={[styles.quickActionCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]} onPress={() => router.push('/(app)/scan')}>
              <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
                <MaterialCommunityIcons name="camera-outline" size={24} color="#4CAF50" />
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={[typography.label, { color: colors.text.primary }]}>Disease Scan</Text>
                <Text style={[typography.caption, { color: colors.text.secondary }]}>Detect & protect</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.quickActionCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]} onPress={() => router.push('/(app)/(tabs)/farms')}>
              <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
                <MaterialCommunityIcons name="sprout-outline" size={24} color="#4CAF50" />
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={[typography.label, { color: colors.text.primary }]}>Add Farm</Text>
                <Text style={[typography.caption, { color: colors.text.secondary }]}>Manage your farms</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.quickActionCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]} onPress={() => router.push('/(app)/(tabs)/market')}>
              <View style={[styles.iconBox, { backgroundColor: '#FFF3E0' }]}>
                <MaterialCommunityIcons name="cart-outline" size={24} color="#FF9800" />
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={[typography.label, { color: colors.text.primary }]}>Market Place</Text>
                <Text style={[typography.caption, { color: colors.text.secondary }]}>Buy & sell crops</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.quickActionCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]} onPress={() => router.push('/(app)/ai')}>
              <View style={[styles.iconBox, { backgroundColor: '#F3E5F5' }]}>
                <MaterialCommunityIcons name="robot-outline" size={24} color="#9C27B0" />
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={[typography.label, { color: colors.text.primary }]}>AI Tools</Text>
                <Text style={[typography.caption, { color: colors.text.secondary }]}>Smart insights</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h2, { color: colors.text.primary }]}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/notifications')}>
              <Text style={[typography.label, { color: colors.brand.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          {dashData?.data?.recentOrders?.length > 0 ? (
             dashData.data.recentOrders.map(order => (
               <View key={order.id} style={[styles.farmCard, { backgroundColor: colors.surface.card, borderColor: colors.border, marginBottom: 8 }]}>
                  <MaterialCommunityIcons name="shopping-outline" size={24} color={colors.brand.primary} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[typography.label, { color: colors.text.primary }]}>Order #{order.id}</Text>
                    <Text style={[typography.caption, { color: colors.text.secondary }]}>{order.status}</Text>
                  </View>
               </View>
             ))
          ) : (
            <Text style={[typography.body, { color: colors.text.secondary, textAlign: 'center', marginVertical: 20 }]}>
              No recent activity
            </Text>
          )}
        </View>

        {/* Weather Forecast */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h2, { color: colors.text.primary }]}>Weather Forecast</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/weather')}>
              <Text style={[typography.label, { color: colors.brand.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.weatherCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <View style={styles.weatherCurrent}>
              <MaterialCommunityIcons 
                name={weatherData?.data?.condition?.includes('rain') ? "weather-rainy" : "weather-partly-cloudy"} 
                size={48} 
                color={colors.text.primary} 
              />
              <View style={{ marginLeft: 16 }}>
                <Text style={[typography.display, { color: colors.text.primary, lineHeight: 40 }]}>{weatherData?.data?.temp_c || '--'}°c</Text>
                <Text style={[typography.body, { color: colors.text.secondary, textTransform: 'capitalize' }]}>
                  {weatherData?.data?.condition || 'Loading...'}
                </Text>
              </View>
            </View>
            
            <View style={styles.weatherDays}>
              {weatherData?.data?.daily?.map((day, i) => (
                <View key={i} style={{ alignItems: 'center' }}>
                  <Text style={[typography.caption, { color: colors.text.secondary }]}>{day.day}</Text>
                  <MaterialCommunityIcons 
                    name={day.condition.toLowerCase().includes('rain') ? "weather-rainy" : (day.condition.toLowerCase().includes('clear') ? "weather-sunny" : "weather-cloudy")} 
                    size={20} 
                    color={day.condition.toLowerCase().includes('clear') ? "#FF9800" : colors.text.primary} 
                    style={{ marginVertical: 8 }}
                  />
                  <Text style={[typography.caption, { color: colors.text.primary, fontWeight: 'bold' }]}>
                    {day.high_c}°
                  </Text>
                  <Text style={[typography.caption, { color: colors.text.secondary, fontSize: 10 }]}>{day.low_c}°</Text>
                </View>
              )) || <Text style={{ color: colors.text.secondary }}>No forecast data</Text>}
            </View>
          </View>
        </View>

        {/* My Farms */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h2, { color: colors.text.primary }]}>My Farms Overview</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/(tabs)/farms')}>
              <Text style={[typography.label, { color: colors.brand.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={[styles.farmCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.brand.primaryLight }]}>
              <MaterialCommunityIcons name="map-marker-outline" size={24} color={colors.brand.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[typography.label, { color: colors.text.primary }]}>Total Farms Registered</Text>
              <Text style={[typography.caption, { color: colors.text.secondary }]}>Across all locations</Text>
            </View>
            <View style={[styles.badge, { borderColor: colors.brand.primary }]}>
              <Text style={[typography.caption, { color: colors.brand.primary }]}>{dashData?.data?.farms || 0} Farms</Text>
            </View>
          </View>
          <View style={[styles.farmCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.brand.primaryLight }]}>
              <MaterialCommunityIcons name="sprout" size={24} color={colors.brand.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[typography.label, { color: colors.text.primary }]}>Total Crops Planted</Text>
              <Text style={[typography.caption, { color: colors.text.secondary }]}>Current season</Text>
            </View>
            <View style={[styles.badge, { borderColor: colors.brand.primary }]}>
              <Text style={[typography.caption, { color: colors.brand.primary }]}>{dashData?.data?.crops?.total || 0} Crops</Text>
            </View>
          </View>
        </View>

        {/* Top Market Prices */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h2, { color: colors.text.primary }]}>Top Market Prices</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/prices')}>
              <Text style={[typography.label, { color: colors.brand.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          
          {(pricesData?.data || []).slice(0, 4).map((item) => (
            <View key={item.id} style={[styles.marketCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
              <MaterialCommunityIcons name="storefront-outline" size={24} color="#FF9800" />
              <Text style={[typography.label, { color: colors.text.primary, flex: 1, marginLeft: 12 }]} numberOfLines={1}>
                {item.commodity}
              </Text>
              <Text style={[typography.label, { color: colors.text.primary, fontWeight: 'bold' }]}>
                Rs {Number(item.minimum_price ?? item.average_price ?? 0).toLocaleString()} <Text style={[typography.caption, { color: colors.text.secondary, fontWeight: 'normal' }]}>min / {item.unit || 'unit'}</Text>
              </Text>
            </View>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  alertBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  heroCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  heroActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroActionBtn: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    width: '23%',
  },
  heroActionText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#000',
    marginTop: 8,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  grid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  overviewCard: {
    width: '48%',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressBarBg: {
    height: 4,
    borderRadius: 2,
    width: '100%',
  },
  progressBarFill: {
    height: 4,
    borderRadius: 2,
  },
  quickActionCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  weatherCurrent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  weatherDays: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  farmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  marketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
});
