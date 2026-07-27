import React from 'react';
import MapView, { Marker } from 'react-native-maps';

export function FarmLocationMap({ region, onRegionChange, onSelect }) {
  return (
    <MapView
      style={{ width: '100%', height: '100%' }}
      region={region}
      onRegionChangeComplete={onRegionChange}
      onPress={(event) => onSelect(event.nativeEvent.coordinate)}
    >
      <Marker
        coordinate={{ latitude: region.latitude, longitude: region.longitude }}
        draggable
        onDragEnd={(event) => onSelect(event.nativeEvent.coordinate)}
        title="Farm location"
        accessibilityLabel="Selected farm location"
      />
    </MapView>
  );
}
