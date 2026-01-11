import { useState } from "react";
import RiderMap from "./RiderMap";
import ActiveShipments from "./ActiveShipments";

export default function AdminPortal() {
  const [navigateMap, setNavigateMap] = useState<((lat: number, lng: number) => void) | null>(null);

  const handleNavigate = (lat: number, lng: number) => {
    if (navigateMap) {
      navigateMap(lat, lng);
    }
  };

  return (
    <div className="w-full min-h-screen grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50">
      <RiderMap onMapReady={setNavigateMap} />
      <ActiveShipments onNavigate={handleNavigate} />
    </div>
  );
}

