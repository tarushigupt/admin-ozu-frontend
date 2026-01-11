import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Radio, Crosshair, Lock, Unlock } from "lucide-react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useRiders } from "../../hooks/useRiders";
import RiderMarker from "../../components/map/RiderMarker";
import MapLegend from "../../components/map/MapLegend";
import MapToolbar from "../../components/map/MapToolbar";
import { toast } from "@/lib/toast";

function FitBounds({ coords, autoCenter }: { coords: [number, number][]; autoCenter: boolean }) {
  const map = useMap();
  React.useEffect(() => {
    if (autoCenter && coords.length > 0) {
      const bounds = L.latLngBounds(coords);
      map.fitBounds(bounds.pad(0.2), { animate: true });
    }
  }, [coords, map, autoCenter]);
  return null;
}

function AutoCenterToggle({ autoCenter, setAutoCenter }: { autoCenter: boolean; setAutoCenter: (value: boolean) => void }) {
  return (
    <div className="absolute top-12 left-4 z-[1000]">
      <Button
        onClick={() => setAutoCenter(!autoCenter)}
        size="sm"
        variant={autoCenter ? "default" : "secondary"}
      >
        {autoCenter ? <Lock size={16} /> : <Unlock size={16} />}
        {autoCenter ? 'Auto-center ON' : 'Auto-center OFF'}
      </Button>
    </div>
  );
}

function MapNavigator({ onMapReady }: { onMapReady: (navigateFn: (lat: number, lng: number) => void) => void }) {
  const map = useMap();
  
  React.useEffect(() => {
    const navigateFn = (lat: number, lng: number) => {
      map.flyTo([lat, lng], 16, { duration: 1 });
    };
    onMapReady(navigateFn);
  }, [map, onMapReady]);
  
  return null;
}

function CurrentLocationButton() {
  const map = useMap();

  const goToCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          map.flyTo([position.coords.latitude, position.coords.longitude], 15);
          toast.success('Centered on your location');
        },
        () => {
          toast.error('Could not get your location');
        }
      );
    }
  };

  return (
    <div className="absolute top-20 right-2 z-[1000]">
      <Button
        onClick={goToCurrentLocation}
        size="sm"
        className="bg-white shadow-lg"
      >
        <Crosshair size={18} />
      </Button>
    </div>
  );
}

interface RiderMapProps {
  onMapReady?: (navigateFn: (lat: number, lng: number) => void) => void;
}

export default function RiderMap({ onMapReady }: RiderMapProps = {}) {
  const { riders, loading, lastUpdated, refresh } = useRiders(5000);
  const center = useMemo(() => ({ lat: 28.6139, lng: 77.2090 }), []); // Delhi center
  const coords = riders.map((r) => [r.lat, r.lng] as [number, number]);
  const [autoCenter, setAutoCenter] = useState(false);

  return (
    <div 
      style={{
        height: 'calc(100vh - 140px)',
        width: '100%'
      }}
      className="overflow-hidden rounded-2xl shadow-sm bg-white"
    >
      <Card className="h-full overflow-hidden border-0 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Radio className="h-5 w-5" /> Live Fleet Map
          </CardTitle>
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <Badge variant="secondary" className="text-xs">Updated {new Date(lastUpdated).toLocaleTimeString()}</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="relative h-[calc(100%-5rem)] p-0">
          <MapToolbar loading={loading} onRefresh={refresh} />
          <div className="h-full w-full">
            <MapContainer center={[center.lat, center.lng]} zoom={11} scrollWheelZoom className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitBounds coords={coords} autoCenter={autoCenter} />
              {riders.map((r) => (
                <RiderMarker key={r.id} rider={r} />
              ))}
              {onMapReady && <MapNavigator onMapReady={onMapReady} />}
              <AutoCenterToggle autoCenter={autoCenter} setAutoCenter={setAutoCenter} />
              <CurrentLocationButton />
            </MapContainer>
            <MapLegend availableRiders={riders.filter(r => r.status === 'available').length} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

