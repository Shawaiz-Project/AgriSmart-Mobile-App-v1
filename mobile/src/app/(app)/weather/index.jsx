import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useTheme } from '@/theme/ThemeProvider';
import { WeatherApi } from '@/api/endpoints';

const WEATHER_ICONS = {
  Clear: { name: 'weather-sunny', color: '#F5B041' },
  Clouds: { name: 'weather-cloudy', color: '#95A5A6' },
  Rain: { name: 'weather-pouring', color: '#3498DB' },
  Drizzle: { name: 'weather-rainy', color: '#5DADE2' },
  Thunderstorm: { name: 'weather-lightning-rainy', color: '#8E44AD' },
  Snow: { name: 'weather-snowy', color: '#BDC3C7' },
  Mist: { name: 'weather-fog', color: '#95A5A6' },
  Fog: { name: 'weather-fog', color: '#95A5A6' },
  Haze: { name: 'weather-hazy', color: '#BDC3C7' },
  default: { name: 'weather-partly-cloudy', color: '#F5B041' },
};

function getWeatherIcon(condition) {
  return WEATHER_ICONS[condition] || WEATHER_ICONS.default;
}

export default function WeatherForecast() {
  const { colors, typography, shadows } = useTheme();
  const [locationQuery, setLocationQuery] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [permissionLoading, setPermissionLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocationError('Location permission denied. Showing default location.');
          setLocationQuery({ city: 'Lahore' });
          setPermissionLoading(false);
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setLocationQuery({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      } catch (err) {
        setLocationError('Could not get location. Showing default.');
        setLocationQuery({ city: 'Lahore' });
      } finally {
        setPermissionLoading(false);
      }
    })();
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['weather', locationQuery],
    queryFn: () => WeatherApi.get(locationQuery),
    enabled: !!locationQuery,
  });

  const weather = data?.data?.data || data?.data;
  const isDataLoading = permissionLoading || isLoading;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[typography.h2, { color: colors.text.primary, marginLeft: 16, flex: 1 }]}>Weather Forecast</Text>
        <TouchableOpacity onPress={() => {
          setPermissionLoading(true);
          setLocationQuery(null);
          (async () => {
            try {
              const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
              setLocationQuery({ lat: loc.coords.latitude, lng: loc.coords.longitude });
            } catch {
              setLocationQuery({ city: 'Lahore' });
            } finally {
              setPermissionLoading(false);
            }
          })();
        }}>
          <MaterialCommunityIcons name="refresh" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      </View>

      {isDataLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand.primary} />
          <Text style={[typography.caption, { color: colors.text.secondary, marginTop: 12 }]}>
            {permissionLoading ? 'Getting your location...' : 'Fetching weather...'}
          </Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {locationError && (
            <View style={[styles.errorBanner, { backgroundColor: colors.semantic.warning + '20', borderColor: colors.semantic.warning + '40' }]}>
              <MaterialCommunityIcons name="map-marker-alert-outline" size={16} color={colors.semantic.warning} />
              <Text style={[typography.caption, { color: colors.semantic.warning, marginLeft: 8 }]}>{locationError}</Text>
            </View>
          )}

          {/* Main Weather Card */}
          <View style={[styles.mainCard, { backgroundColor: colors.brand.primary }]}>
            <View style={styles.mainHeader}>
              <MaterialCommunityIcons name="map-marker" size={16} color="#FFF" />
              <Text style={[typography.label, { color: '#FFF', marginLeft: 4 }]}>{weather?.location || 'Unknown'}</Text>
            </View>
            <View style={styles.mainInfo}>
              <MaterialCommunityIcons
                name={getWeatherIcon(weather?.hourly?.[0]?.condition || 'Clear').name}
                size={80}
                color={getWeatherIcon(weather?.hourly?.[0]?.condition || 'Clear').color}
                style={{ marginRight: 16 }}
              />
              <View>
                <Text style={styles.tempText}>{weather?.temp_c ?? '--'}°C</Text>
                <Text style={[typography.body, { color: '#FFF', opacity: 0.9, textTransform: 'capitalize' }]}>
                  {weather?.condition || 'N/A'}
                </Text>
                <Text style={[typography.caption, { color: '#FFF', opacity: 0.7, marginTop: 4 }]}>
                  Feels like {weather?.feels_like_c ?? '--'}°C
                </Text>
              </View>
            </View>
          </View>

          {/* Hourly Forecast */}
          {weather?.hourly?.length > 0 && (
            <View style={styles.section}>
              <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 12 }]}>Hourly</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                {weather.hourly.map((h, i) => {
                  const icon = getWeatherIcon(h.condition);
                  return (
                    <View key={i} style={[styles.hourlyCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                      <Text style={[typography.caption, { color: colors.text.secondary }]}>{h.hour}:00</Text>
                      <MaterialCommunityIcons name={icon.name} size={28} color={icon.color} style={{ marginVertical: 8 }} />
                      <Text style={[typography.label, { color: colors.text.primary }]}>{h.temp_c}°</Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Today's Highlights */}
          <View style={styles.section}>
            <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 16 }]}>Today's Details</Text>
            <View style={styles.grid}>
              <DetailCard icon="weather-windy" label="Wind" value={`${weather?.wind_kph ?? '--'} km/h`} colors={colors} shadows={shadows} typography={typography} />
              <DetailCard icon="water-percent" label="Humidity" value={`${weather?.humidity ?? '--'}%`} colors={colors} shadows={shadows} typography={typography} />
              <DetailCard icon="gauge" label="Pressure" value={`${weather?.pressure_hpa ?? '--'} hPa`} colors={colors} shadows={shadows} typography={typography} />
              <DetailCard icon="white-balance-sunny" label="Sunrise" value={weather?.sunrise || '--'} colors={colors} shadows={shadows} typography={typography} />
              <DetailCard icon="weather-sunset" label="Sunset" value={weather?.sunset || '--'} colors={colors} shadows={shadows} typography={typography} />
              <DetailCard icon="thermometer" label="Feels Like" value={`${weather?.feels_like_c ?? '--'}°C`} colors={colors} shadows={shadows} typography={typography} />
            </View>
          </View>

          {/* 5-Day Forecast */}
          {weather?.daily?.length > 0 && (
            <View style={styles.section}>
              <Text style={[typography.h2, { color: colors.text.primary, marginBottom: 16 }]}>5-Day Forecast</Text>
              <View style={[styles.forecastList, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
                {weather.daily.map((d, i) => {
                  const icon = getWeatherIcon(d.condition);
                  return (
                    <View key={i}>
                      <View style={styles.forecastRow}>
                        <Text style={[typography.body, { color: colors.text.primary, flex: 1 }]}>{d.day}</Text>
                        <View style={styles.forecastCenter}>
                          <MaterialCommunityIcons name={icon.name} size={24} color={icon.color} style={{ marginRight: 8 }} />
                          <Text style={[typography.caption, { color: colors.text.secondary }]}>{d.condition}</Text>
                        </View>
                        <Text style={[typography.body, { color: colors.text.primary, width: 70, textAlign: 'right' }]}>
                          {d.high_c}° <Text style={{ color: colors.text.secondary }}>{d.low_c}°</Text>
                        </Text>
                      </View>
                      {i < weather.daily.length - 1 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function DetailCard({ icon, label, value, colors, shadows, typography }) {
  return (
    <View style={[styles.detailCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}>
      <MaterialCommunityIcons name={icon} size={28} color={colors.brand.primary} style={{ marginBottom: 10 }} />
      <Text style={[typography.caption, { color: colors.text.secondary, marginBottom: 4 }]}>{label}</Text>
      <Text style={[typography.label, { color: colors.text.primary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backButton: { padding: 4, marginLeft: -4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 40 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  mainCard: {
    padding: 24,
    borderRadius: 24,
    marginBottom: 24,
    shadowColor: '#1B5E20',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  mainHeader: { flexDirection: 'row', alignItems: 'center' },
  mainInfo: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  tempText: { fontSize: 56, fontWeight: '700', color: '#FFF', letterSpacing: -2, marginBottom: 4 },
  section: { marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  detailCard: {
    width: '48%',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    alignItems: 'center',
  },
  hourlyCard: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 72,
  },
  forecastList: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  forecastCenter: { flexDirection: 'row', alignItems: 'center', flex: 1.5 },
  divider: { height: 1, marginHorizontal: 16 },
});
