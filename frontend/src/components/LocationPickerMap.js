"use client";

import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "leaflet-defaulticon-compatibility";
import { Navigation } from "lucide-react";
import { useToast } from "../context/ToastContext";

function LocationSelector({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return position ? <Marker position={[position.lat, position.lng]} /> : null;
}

function MapCenterer({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo([position.lat, position.lng], 15, { animate: true });
    }
  }, [map, position]);
  return null;
}

export default function LocationPickerMap({ onLocationSelect }) {
  const defaultCenter = { lat: 9.03, lng: 38.74 };
  const [position, setPosition] = useState(null);
  const [initialLocationFetched, setInitialLocationFetched] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (navigator.geolocation && !initialLocationFetched) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setPosition(newPos);
          onLocationSelect(newPos);
          setInitialLocationFetched(true);
        },
        () => {
          setInitialLocationFetched(true);
        }
      );
    } else {
      setInitialLocationFetched(true);
    }
  }, [initialLocationFetched, onLocationSelect]);

  const handlePositionChange = (newPos) => {
    setPosition(newPos);
    onLocationSelect(newPos);
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser.", "warning");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPosition(newPos);
        onLocationSelect(newPos);
      },
      () => {
        showToast("Please enable location permissions to use GPS.", "warning");
      }
    );
  };

  const mapCenter = position || defaultCenter;

  return (
    <div className="w-full h-[280px] sm:h-[380px] rounded-2xl overflow-hidden border border-border shadow-xs relative z-10">
      <MapContainer
        center={[mapCenter.lat, mapCenter.lng]}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationSelector position={position} setPosition={handlePositionChange} />
        {position && <MapCenterer position={position} />}
      </MapContainer>

      {!position && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900/80 text-white px-3.5 py-1.5 rounded-full text-xs font-semibold z-[1000] pointer-events-none whitespace-nowrap">
          Click on the map to drop a pin
        </div>
      )}

      <button
        type="button"
        onClick={handleGetCurrentLocation}
        className="absolute bottom-4 right-3 bg-surface text-primary p-2.5 rounded-xl shadow-md border border-border hover:bg-surface-hover z-[1000] flex items-center justify-center transition-colors cursor-pointer"
        title="Use Current Location"
        aria-label="Use Current Location"
      >
        <Navigation size={18} />
      </button>
    </div>
  );
}
