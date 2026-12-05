import React, { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed, MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Centered near Himar Coffee, Tarogong Kidul, Garut.
const DEFAULT_CENTER = [-7.2074, 107.8916];

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapViewport({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) map.flyTo(position, Math.max(map.getZoom(), 16), { duration: 0.5 });
  }, [map, position]);

  return null;
}

function DraggablePin({ position, onSelect }) {
  const icon = L.divIcon({
    className: 'delivery-map-pin',
    html: '<span class="delivery-map-pin__dot"></span>',
    iconSize: [30, 38],
    iconAnchor: [15, 34],
  });

  return (
    <Marker
      position={position}
      icon={icon}
      draggable
      eventHandlers={{
        dragend(event) {
          const point = event.target.getLatLng();
          onSelect(point.lat, point.lng);
        },
      }}
    />
  );
}

export default function DeliveryLocationPicker({ position, onSelect, onLocate, locating }) {
  const center = position || DEFAULT_CENTER;

  return (
    <div className="overflow-hidden border border-[#ded2c1] bg-[#fbf7f0]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ded2c1] px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#281a13]">
          <MapPin className="h-4 w-4 text-[#b5451d]" aria-hidden="true" />
          <span>Pilih titik pengantaran</span>
        </div>
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          className="inline-flex min-h-10 items-center gap-2 border border-[#d3c3ad] px-3 text-xs font-bold text-[#281a13] transition hover:border-[#b5451d] disabled:cursor-wait disabled:opacity-60"
        >
          <LocateFixed className="h-4 w-4" aria-hidden="true" />
          {locating ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}
        </button>
      </div>

      <MapContainer
        center={center}
        zoom={position ? 16 : 13}
        scrollWheelZoom
        className="delivery-location-map"
        aria-label="Peta untuk memilih lokasi pengantaran"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onSelect={onSelect} />
        <MapViewport position={position} />
        {position && <DraggablePin position={position} onSelect={onSelect} />}
      </MapContainer>

      <p className="border-t border-[#ded2c1] px-4 py-3 text-xs leading-5 text-[#6b625b]">
        Klik peta untuk menaruh pin, lalu geser pin ke titik rumah atau patokan yang tepat.
      </p>
    </div>
  );
}
