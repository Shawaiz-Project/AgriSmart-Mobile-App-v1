module.exports = {
  name: 'AgriSmart',
  slug: 'agrismart',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'agrismart',
  userInterfaceStyle: 'automatic',
  icon: './assets/images/app-icon.png',
  splash: {
    image: './assets/images/splash.png',
    resizeMode: 'cover',
    backgroundColor: '#ffffff',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'app.agrismart.mobile',
    associatedDomains: ['applinks:app.agrismart.com'],
    infoPlist: {
      NSCameraUsageDescription:
        'AgriSmart uses the camera to scan crops for disease.',
      NSPhotoLibraryUsageDescription:
        'Select a photo to scan for crop disease.',
      NSLocationWhenInUseUsageDescription:
        'AgriSmart uses your location for weather and farm coordinates.',
    },
  },
  android: {
    package: 'app.agrismart.mobile',
    permissions: [
      'CAMERA',
      'READ_EXTERNAL_STORAGE',
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
    ],
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          { scheme: 'agrismart' },
          { scheme: 'https', host: 'app.agrismart.com' },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  web: {
    // Expo web's image pipeline accepts PNG, while favicon.ico remains available in assets for external hosting.
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-notifications',
    'expo-camera',
    'expo-image-picker',
    'expo-location',
  ],
};
