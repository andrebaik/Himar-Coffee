import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { STORE_COORDS } from '../../lib/location.js';

const PIN_ICON = L.divIcon({
  className: '',
  html: `<svg width="36" height="44" viewBox="0 0 36 44" aria-hidden="true">
    <path d="M18 43C18 43 34 27.5 34 17A16 16 0 1 0 2 17C2 27.5 18 43 18 43Z" fill="#000" stroke="#fffbf2" stroke-width="2"/>
    <circle cx="18" cy="17" r="6" fill="#c7a17a"/>
  </svg>`,
  iconSize: [36, 44],
  iconAnchor: [18, 43],
});

/**
 * Peta pin point: ketuk peta atau geser pin untuk menentukan titik antar.
 * `value` adalah { lat, lng } atau null bila titik belum dipilih.
 */
export default function LocationPicker({ value, onChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const map = L.map(containerRef.current, { scrollWheelZoom: false, inertia: false }).setView(
      [STORE_COORDS.lat, STORE_COORDS.lng],
      15
    );
    // Tulisan "Leaflet" dihapus; atribusi OpenStreetMap wajib tetap ada (lisensi ODbL), dibuat samar lewat CSS.
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.on('click', (event) => onChangeRef.current(event.latlng.wrap()));
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const lat = value?.lat;
  const lng = value?.lng;

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (lat === undefined || lng === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const marker = L.marker([lat, lng], {
        icon: PIN_ICON,
        draggable: true,
        autoPan: true,
        title: 'Geser untuk menyesuaikan titik',
      }).addTo(map);
      marker.on('dragend', () => onChangeRef.current(marker.getLatLng().wrap()));
      markerRef.current = marker;
    }

    // Pusatkan hanya bila pin di luar layar (mis. dari GPS atau link), agar peta tidak melompat saat digeser.
    if (!map.getBounds().contains([lat, lng])) {
      map.setView([lat, lng], 17);
    }
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Peta untuk memilih titik lokasi pengantaran"
      className="himar-location-map isolate h-80 w-full border border-black bg-white"
    />
  );
}
