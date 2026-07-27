import React, { useEffect, useMemo } from 'react';

export function FarmLocationMap({ region, onSelect }) {
  useEffect(() => {
    const receiveLocation = (event) => {
      if (!event?.data || event.data.source !== 'agrismart-farm-map') return;
      const latitude = Number(event.data.latitude);
      const longitude = Number(event.data.longitude);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        onSelect({ latitude, longitude });
      }
    };
    window.addEventListener('message', receiveLocation);
    return () => window.removeEventListener('message', receiveLocation);
  }, [onSelect]);

  const source = useMemo(() => {
    const latitude = Number(region.latitude);
    const longitude = Number(region.longitude);
    return `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width,initial-scale=1" />
          <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
          <style>html,body,#map{height:100%;margin:0} .leaflet-control-attribution{font-size:10px}</style>
        </head>
        <body>
          <div id="map" aria-label="Interactive farm location map"></div>
          <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
          <script>
            const map = L.map('map').setView([${latitude}, ${longitude}], 13);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              attribution: '&copy; OpenStreetMap contributors'
            }).addTo(map);
            const marker = L.marker([${latitude}, ${longitude}], { draggable: true }).addTo(map);
            const send = (position) => parent.postMessage({
              source: 'agrismart-farm-map',
              latitude: position.lat,
              longitude: position.lng
            }, '*');
            map.on('click', (event) => {
              marker.setLatLng(event.latlng);
              send(event.latlng);
            });
            marker.on('dragend', () => send(marker.getLatLng()));
          </script>
        </body>
      </html>`;
  }, [region.latitude, region.longitude]);

  return React.createElement('iframe', {
    title: 'Select farm location on map',
    srcDoc: source,
    style: { width: '100%', height: '100%', border: 0 },
  });
}
