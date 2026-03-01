import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Button } from '@/components/ui/button';
import { LocateFixed } from 'lucide-react';

// Fix for default Leaflet icon not showing
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// (Removed legacy LocationMarker component)

export default function MapComponent({
    markers = [], // New prop: Array of { lat, lng, title, onClick (optional), icon (optional) }
    initialLat,
    initialLng,
    onLocationSelect,
    readOnly = false,
    height = "300px",
    radiusKm = 0,

    immediateUpdate = false,
    userLocation = null // New prop for Real-time User position
}) {
    const defaultCenter = { lat: 4.6097, lng: -74.0817 }; // Bogotá default
    const [position, setPosition] = useState(initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null);
    const [map, setMap] = useState(null);

    // Sync props to state (Single Marker Mode)
    useEffect(() => {
        if (initialLat && initialLng) {
            const newPos = { lat: initialLat, lng: initialLng };
            setPosition(newPos);
            if (map) {
                map.flyTo(newPos, map.getZoom());
            }
        }
    }, [initialLat, initialLng, map]);

    // Handle map clicks (Single Marker Selection Mode)
    const MapEvents = () => {
        useMapEvents({
            click(e) {
                if (!readOnly && onLocationSelect) {
                    setPosition(e.latlng);
                    if (immediateUpdate) onLocationSelect(e.latlng);
                    map.flyTo(e.latlng, map.getZoom());
                }
            },
        });
        return null;
    };

    // ... (Resizing effects remain same) ...
    // Robust resizing fix
    useEffect(() => {
        if (map) {
            const timer = setTimeout(() => {
                map.invalidateSize();
            }, 100); // 100ms
            return () => clearTimeout(timer);
        }
    }, [map]);

    // Also re-invalidate when modal might have finished transitioning
    useEffect(() => {
        if (map) {
            const timer = setTimeout(() => {
                map.invalidateSize();
            }, 500); // 500ms safety net
            return () => clearTimeout(timer);
        }
    }, [map]);


    // FIT BOUNDS if multiple markers provided
    useEffect(() => {
        if (map && markers.length > 0) {
            try {
                const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng]));
                // Include current position if exists
                if (position) bounds.extend([position.lat, position.lng]);

                if (bounds.isValid()) {
                    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
                }
            } catch (e) { console.warn("Could not fit bounds", e); }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, markers]);


    // AUTO-LOCATE: If no initial position, try to get user's location
    const [hasAutoLocated, setHasAutoLocated] = useState(false);
    useEffect(() => {
        // Auto-locate if no initial pos and no markers (or even if markers exist, we might want user location? Logic depends on usage)
        // For now, removing !readOnly constraint so "Maps" view (which is readOnly) can show user location.
        if (map && !initialLat && !initialLng && !position && !hasAutoLocated) {
            setHasAutoLocated(true); // Helper to avoid double runs
            if ("geolocation" in navigator) {
                navigator.geolocation.getCurrentPosition((pos) => {
                    const { latitude, longitude } = pos.coords;
                    const newPos = { lat: latitude, lng: longitude };
                    setPosition(newPos);
                    map.flyTo(newPos, 15);
                }, (error) => {
                    console.warn("Auto-location failed:", error);
                });
            }
        }
    }, [map, readOnly, initialLat, initialLng, position, hasAutoLocated, markers]);

    const [confirmBtnText, setConfirmBtnText] = useState("Confirmar Ubicación");

    const handleConfirm = () => {
        if (onLocationSelect && position) {
            onLocationSelect(position);
            // Visual feedback
            setConfirmBtnText("¡Ubicación Fijada! ✅");
            setTimeout(() => setConfirmBtnText("Confirmar Ubicación"), 2000);
        }
    };

    // Manual Locate Function
    const handleLocateMe = (e) => {
        e.preventDefault(); // Prevent form submit
        e.stopPropagation();

        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition((pos) => {
                const { latitude, longitude } = pos.coords;
                const newPos = { lat: latitude, lng: longitude };
                setPosition(newPos);
                if (map) map.flyTo(newPos, 16);
                if (onLocationSelect && immediateUpdate) onLocationSelect(newPos);
            }, (error) => {
                console.warn("Manual location failed:", error);
                alert("No pudimos obtener tu ubicación actual.");
            });
        }
    };

    return (
        <div className="flex flex-col gap-2 w-full relative" style={{ height }}>
            <div className="absolute inset-0 w-full h-full rounded-xl overflow-hidden z-0">
                <MapContainer
                    center={position || defaultCenter}
                    zoom={13}
                    scrollWheelZoom={true}
                    style={{ height: "100%", width: "100%", zIndex: 1 }}
                    ref={setMap}
                    className="leaflet-map-container"
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <MapEvents />

                    {/* Locate Me Button Overlay */}
                    {!readOnly && (
                        <div className="absolute top-4 right-4 z-[1000]">
                            <Button
                                size="icon"
                                variant="secondary"
                                className="h-10 w-10 rounded-full shadow-lg bg-white hover:bg-slate-100 text-blue-600 border border-slate-200"
                                onClick={handleLocateMe}
                                title="Mi Ubicación Actual"
                                type="button"
                            >
                                <LocateFixed size={20} />
                            </Button>
                        </div>
                    )}

                    {/* SINGLE SELECTION MARKER (Focused Location) - RED PULSE */
                        position && (
                            <Marker
                                position={position}
                                zIndexOffset={100}
                                icon={L.divIcon({
                                    className: 'custom-red-marker mt-[-10px] ml-[-10px]', // Align center
                                    iconSize: [20, 20],
                                    iconAnchor: [10, 10]
                                })}
                            >
                                <Popup>Ubicación Seleccionada</Popup>
                            </Marker>
                        )}

                    {/* USER LOCATION MARKER (Passed from Parent) - BLUE PULSE */
                        userLocation && (
                            <Marker
                                position={userLocation}
                                zIndexOffset={1000}
                                icon={L.divIcon({
                                    className: 'custom-user-marker mt-[-10px] ml-[-10px]', // Align center
                                    iconSize: [20, 20],
                                    iconAnchor: [10, 10]
                                })}
                            >
                                <Popup>Tu Ubicación</Popup>
                            </Marker>
                        )}

                    {/* MULTIPLE BUSINESS MARKERS */}
                    {markers.map((marker, idx) => {
                        // Determine Icon based on Category - ALL RED as requested
                        let iconHtml = '<span class="material-symbols-outlined text-red-500 text-[32px] drop-shadow-lg filter">storefront</span>'; // Default Red

                        if (marker.category === 'RESTAURANTE') {
                            iconHtml = '<span class="material-symbols-outlined text-red-600 text-[32px] drop-shadow-md filter">restaurant</span>';
                        } else if (marker.category === 'SALUD' || marker.category === 'CITAS') {
                            iconHtml = '<span class="material-symbols-outlined text-red-500 text-[32px] drop-shadow-md filter">medical_services</span>';
                        }

                        const customIcon = L.divIcon({
                            html: `<div class="marker-pin transform transition-transform hover:scale-110">${iconHtml}</div>`,
                            className: 'custom-div-icon bg-transparent',
                            iconSize: [32, 32],
                            iconAnchor: [16, 32],
                            popupAnchor: [0, -30]
                        });

                        return (
                            <Marker
                                key={idx}
                                position={[marker.lat, marker.lng]}
                                icon={customIcon}
                                eventHandlers={{
                                    click: () => {
                                        if (marker.onClick) marker.onClick();
                                    }
                                }}
                            >
                                <Popup>
                                    <div className="text-center">
                                        <strong className="block text-sm font-bold">{marker.title}</strong>
                                        {marker.subtitle && <span className="text-xs text-gray-500">{marker.subtitle}</span>}
                                    </div>
                                </Popup>
                            </Marker>
                        )
                    })}

                    {/* Render delivery radius circle */}
                    {radiusKm > 0 && position && (
                        <Circle
                            center={position}
                            pathOptions={{ fillColor: 'blue', color: 'blue' }}
                            radius={radiusKm * 1000}
                        />
                    )}

                    {!position && !readOnly && (
                        <Popup position={defaultCenter}>
                            Toca el mapa para seleccionar tu ubicación.
                        </Popup>
                    )}
                </MapContainer>
            </div>

            {!readOnly && onLocationSelect && (
                <div className="absolute bottom-4 left-4 right-4 z-[1000]">
                    <Button
                        onClick={handleConfirm}
                        disabled={!position}
                        className="w-full bg-green-600 hover:bg-green-700 text-white shadow-lg"
                        type="button"
                    >
                        {confirmBtnText}
                    </Button>
                </div>
            )}
        </div>
    );
}
