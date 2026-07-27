import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Modal, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import { router, usePathname } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { useUIStore } from '@/store/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = width * 0.75;
const logo = require('../../../assets/images/app-icon.png');

export function AppDrawer() {
  const { colors, typography } = useTheme();
  const { isDrawerOpen, closeDrawer } = useUIStore();
  const translateX = useSharedValue(-DRAWER_WIDTH);
  const pathname = usePathname();

  useEffect(() => {
    if (isDrawerOpen) {
      translateX.value = withTiming(0, { duration: 300 });
    } else {
      translateX.value = withTiming(-DRAWER_WIDTH, { duration: 300 });
    }
  }, [isDrawerOpen]);

  const handleClose = () => {
    translateX.value = withTiming(-DRAWER_WIDTH, { duration: 300 }, (finished) => {
      if (finished) {
        runOnJS(closeDrawer)();
      }
    });
  };

  const navigate = (path) => {
    handleClose();
    setTimeout(() => {
      router.push(path);
    }, 300);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const animatedBgStyle = useAnimatedStyle(() => ({
    opacity: translateX.value === -DRAWER_WIDTH ? 0 : withTiming(1, { duration: 300 })
  }));

  if (!isDrawerOpen && translateX.value === -DRAWER_WIDTH) return null;

  return (
    <Modal visible={isDrawerOpen} transparent animationType="none" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        {/* Backdrop */}
        <TouchableOpacity 
          style={StyleSheet.absoluteFillObject} 
          activeOpacity={1} 
          onPress={handleClose}
        >
          <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.5)' }, animatedBgStyle]} />
        </TouchableOpacity>

        {/* Drawer Content */}
        <Animated.View style={[styles.drawer, { width: DRAWER_WIDTH, backgroundColor: colors.surface.background }, animatedStyle]}>
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View style={[styles.logoBox, { backgroundColor: colors.brand.primaryLight }]}>
                <Image source={logo} style={styles.logoImage} resizeMode="contain" accessibilityLabel="AgriSmart logo" />
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={[typography.h2, { color: colors.text.primary, fontWeight: 'bold' }]}>AgriSmart</Text>
                <Text style={[typography.caption, { color: colors.text.secondary }]}>Empowering Farmers</Text>
              </View>
            </View>

            <View style={styles.menuItems}>
              <MenuItem 
                icon="home-variant-outline" label="Dashboard" path="/(app)/(tabs)" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
              <MenuItem 
                icon="leaf" label="My Farms" path="/(app)/(tabs)/farms" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
              <MenuItem 
                icon="robot-outline" label="AI Assistant" path="/(app)/ai" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
              <MenuItem 
                icon="crop-free" label="Disease Scanner" path="/(app)/scan" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
              <MenuItem 
                icon="storefront-outline" label="Marketplace" path="/(app)/(tabs)/market" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
              <MenuItem
                icon="package-variant-closed" label="Marketplace Orders" path="/(app)/orders"
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography}
              />
              <MenuItem
                icon="chart-line" label="AMIS Market Prices" path="/(app)/prices"
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography}
              />
              <MenuItem
                icon="crown-outline" label="Subscription" path="/(app)/subscription"
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography}
              />
              <MenuItem 
                icon="weather-partly-cloudy" label="Weather Forecast" path="/(app)/weather" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
              
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              
              <MenuItem 
                icon="cog-outline" label="Settings" path="/(app)/settings" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
              <MenuItem 
                icon="help-circle-outline" label="Support & FAQ" path="/(app)/settings/support" 
                currentPath={pathname} navigate={navigate} colors={colors} typography={typography} 
              />
            </View>

          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function MenuItem({ icon, label, path, currentPath, navigate, colors, typography }) {
  const isActive = currentPath === path || (path !== '/(app)/(tabs)' && currentPath.startsWith(path));
  return (
    <TouchableOpacity 
      style={[
        styles.menuItem, 
        isActive && { backgroundColor: colors.brand.primary + '1A' }
      ]}
      onPress={() => navigate(path)}
    >
      <MaterialCommunityIcons name={icon} size={24} color={isActive ? colors.brand.primary : colors.text.secondary} />
      <Text style={[
        typography.body, 
        { color: isActive ? colors.brand.primary : colors.text.primary, marginLeft: 16, fontWeight: isActive ? 'bold' : 'normal' }
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawer: {
    flex: 1,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    overflow: 'hidden',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: { width: 46, height: 46, borderRadius: 23 },
  menuItems: {
    padding: 16,
    paddingTop: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 4,
  },
  divider: {
    height: 1,
    marginVertical: 16,
  }
});
