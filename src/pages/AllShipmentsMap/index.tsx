import { useState, useEffect, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Home,
  Map as MapIcon,
  ClipboardList,
  Bike,
  RefreshCw,
} from "lucide-react";
import Lottie from "lottie-react";
import riderAnimation from "@/assets/loader-rider.json";
import { ShipmentAPI } from "@/lib/api";

// Fix for default marker icons in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom icons
const adminIcon = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCAzMCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTUgMEMxMC4wMjk0IDAgNiA0LjAyOTQzIDYgOUM2IDEzLjQ3MDYgMTUgMzAgMTUgMzBDMTUgMzAgMjQgMTMuNDcwNiAyNCA5QzI0IDQuMDI5NDMgMTkuOTcwNiAwIDE1IDBaIiBmaWxsPSIjM0I4MkY2Ii8+PGNpcmNsZSBjeD0iMTUiIGN5PSI5IiByPSI0IiBmaWxsPSJ3aGl0ZSIvPjwvc3ZnPg==",
  iconSize: [30, 40],
  iconAnchor: [15, 40],
  popupAnchor: [0, -40],
});

const customerIcon = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCAzMCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTUgMEMxMC4wMjk0IDAgNiA0LjAyOTQzIDYgOUM2IDEzLjQ3MDYgMTUgMzAgMTUgMzBDMTUgMzAgMjQgMTMuNDcwNiAyNCA5QzI0IDQuMDI5NDMgMTkuOTcwNiAwIDE1IDBaIiBmaWxsPSIjRUYzNDM0Ii8+PGNpcmNsZSBjeD0iMTUiIGN5PSI5IiByPSI0IiBmaWxsPSJ3aGl0ZSIvPjwvc3ZnPg==",
  iconSize: [30, 40],
  iconAnchor: [15, 40],
  popupAnchor: [0, -40],
});

const riderIcon = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCAzMCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTUgMEMxMC4wMjk0IDAgNiA0LjAyOTQzIDYgOUM2IDEzLjQ3MDYgMTUgMzAgMTUgMzBDMTUgMzAgMjQgMTMuNDcwNiAyNCA5QzI0IDQuMDI5NDMgMTkuOTcwNiAwIDE1IDBaIiBmaWxsPSIjMTBCOTgxIi8+PGNpcmNsZSBjeD0iMTUiIGN5PSI5IiByPSI0IiBmaWxsPSJ3aGl0ZSIvPjwvc3ZnPg==",
  iconSize: [30, 40],
  iconAnchor: [15, 40],
  popupAnchor: [0, -40],
});

interface Shipment {
  id: number;
  adminLocation: { latitude: number; longitude: number; address: string };
  customer: {
    name: string;
    mobile: string;
    locationLink: string;
    address: string;
    landmark: string;
    lat?: number;
    lng?: number;
  };
  deliveryPrice: number;
  status: string;
  acceptedRiderId?: string;
  acceptedRider?: {
    id: string;
    name: string;
    mobile: string;
    location: { lat: number; lng: number };
  };
  createdAt: string;
}

function MapUpdater({ bounds }: { bounds: L.LatLngBounds | null }) {
  const map = useMap();

  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [bounds, map]);

  return null;
}

function AllShipmentsMap() {
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(
    null
  );
  const [currentAdminMobile, setCurrentAdminMobile] = useState<string>("");
  const [currentAdminLocation, setCurrentAdminLocation] = useState<any>(null);
  const errorShownRef = useRef(false);

  useEffect(() => {
    // Get admin location from localStorage for display (optional)
    const adminMobile = localStorage.getItem("adminMobile");
    const adminLocation = localStorage.getItem("adminLocation");

    if (adminMobile) {
      setCurrentAdminMobile(adminMobile);
    }
    if (adminLocation) {
      setCurrentAdminLocation(JSON.parse(adminLocation));
    }

    fetchAllShipments();

    // Auto-refresh every 5 seconds
    const interval = setInterval(() => fetchAllShipments(), 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAllShipments = async () => {
    try {
      // Use authenticated API - no need for adminMobile query param
      const data = await ShipmentAPI.getActive();

      // Ensure data is an array
      if (!Array.isArray(data)) {
        console.error("Expected array from getActive, got:", typeof data);
        setShipments([]);
        setLoading(false);
        return;
      }

      // Parse customer locations and fetch rider locations
      const shipmentsWithLocations = await Promise.all(
        data.map(async (shipment: any) => {
          const customerCoords = parseLocationLink(
            shipment.customer?.locationLink
          );

          let riderLocation = null;
          if (shipment.acceptedRiderId) {
            try {
              const riderData = await ShipmentAPI.getRiderLocation(
                shipment.acceptedRiderId
              );
              riderLocation = {
                id: shipment.acceptedRiderId,
                name: riderData.name,
                mobile: riderData.mobile,
                location: { lat: riderData.lat, lng: riderData.lng },
              };
            } catch (error) {
              console.error("Failed to fetch rider location:", error);
            }
          }

          return {
            ...shipment,
            customer: {
              ...shipment.customer,
              lat: customerCoords?.lat,
              lng: customerCoords?.lng,
            },
            acceptedRider: riderLocation,
          };
        })
      );

      setShipments(shipmentsWithLocations);
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch shipments:", error);
      // If authentication fails, redirect to login
      if (error instanceof Error && error.message.includes("authentication")) {
        if (!errorShownRef.current) {
          toast.error("Please login to view shipments");
          errorShownRef.current = true;
          setTimeout(() => navigate("/login"), 1500);
        }
      }
      setLoading(false);
    }
  };

  const parseLocationLink = (
    link: string
  ): { lat: number; lng: number } | null => {
    try {
      const qMatch = link.match(/[?&]q=([0-9.-]+),([0-9.-]+)/);
      if (qMatch) {
        return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
      }
      const coordMatch = link.match(/([0-9.-]+),\s*([0-9.-]+)/);
      if (coordMatch) {
        return {
          lat: parseFloat(coordMatch[1]),
          lng: parseFloat(coordMatch[2]),
        };
      }
      return null;
    } catch (error) {
      return null;
    }
  };

  const calculateBounds = (): L.LatLngBounds | null => {
    const points: [number, number][] = [];

    // Add admin location once
    if (currentAdminLocation) {
      points.push([
        currentAdminLocation.latitude,
        currentAdminLocation.longitude,
      ]);
    }

    // Add all customer and rider locations
    shipments.forEach((shipment) => {
      if (shipment.customer.lat && shipment.customer.lng) {
        points.push([shipment.customer.lat, shipment.customer.lng]);
      }
      if (shipment.acceptedRider) {
        points.push([
          shipment.acceptedRider.location.lat,
          shipment.acceptedRider.location.lng,
        ]);
      }
    });

    if (points.length > 0) {
      return L.latLngBounds(points);
    }
    return null;
  };

  const bounds = calculateBounds();
  const defaultCenter: [number, number] = [12.9716, 77.5946]; // Bangalore

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "assigned":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "picked_up":
        return "bg-green-100 text-green-800 border-green-300";
      case "delivered":
        return "bg-gray-100 text-gray-800 border-gray-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Lottie animationData={riderAnimation} loop style={{ width: 180 }} />
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-white">
        <div
          className="w-full max-w-[35%] mx-auto min-h-screen pb-[100px] font-[DM Sans]"
          style={{ maxWidth: window.innerWidth <= 768 ? "100%" : "35%" }}
        >
          {/* HEADER */}
          <header className="px-4 pt-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-[109px] h-[46px] flex items-center cursor-pointer"
                onClick={() => navigate("/shipment")}
              >
                <img
                  src="/ozu-logo.png"
                  alt="OZU"
                  className="h-[32px] w-auto object-contain"
                />
              </div>
            </div>

            <button
              onClick={() => navigate("/profile")}
              className="w-10 h-10 rounded-full overflow-hidden"
            >
              <img
                src="/ava2.png"
                alt="Profile"
                className="w-full h-full object-cover"
              />
            </button>
          </header>

          {/* TITLE */}
          <div className="px-4 mt-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-semibold text-black">
                  Deliveries Map
                </h2>
                <p className="text-[13px] text-gray-500 mt-1">
                  Track all your active deliveries
                </p>
              </div>
              <button
                onClick={() => fetchAllShipments()}
                disabled={loading}
                className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-5 h-5 text-gray-600 ${
                    loading ? "animate-spin" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Shipments Count */}
          <div className="px-4 mt-4">
            <div className="bg-[#FFCA28] rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-black">
                  Active Shipments
                </p>
                <p className="text-[24px] font-bold text-black">
                  {shipments.length}
                </p>
              </div>
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                <MapIcon className="w-6 h-6 text-[#FFCA28]" />
              </div>
            </div>
          </div>

          {/* Map Indicators - Outside map, won't reload */}
          <div className="px-4 mt-4">
            <div className="flex items-center justify-between mb-3">
              {/* Live Indicator */}
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm px-2.5 py-1.5">
                <div className="flex items-center gap-2 text-[11px] text-gray-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Live Tracking</span>
                </div>
              </div>

              {/* Map Legend */}
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-2.5">
                <div className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span className="text-gray-700 text-[11px]">Shop</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                    <span className="text-gray-700 text-[11px]">Customer</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span className="text-gray-700 text-[11px]">Rider</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Map Container */}
          <div className="px-4 mb-6">
            <div
              className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm relative z-0"
              style={{ height: "350px" }}
            >
              <MapContainer
                center={defaultCenter}
                zoom={12}
                style={{ height: "100%", width: "100%" }}
                scrollWheelZoom={true}
                zoomControl={false}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapUpdater bounds={bounds} />

                {/* Admin/Shop Marker */}
                {currentAdminLocation && (
                  <Marker
                    position={[
                      currentAdminLocation.latitude,
                      currentAdminLocation.longitude,
                    ]}
                    icon={adminIcon}
                  >
                    <Popup maxWidth={300}>
                      <div className="text-sm">
                        <div className="font-bold text-blue-600 mb-2">
                          Your Shop Location
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-gray-600">
                            {currentAdminLocation.address}
                          </p>
                          <p className="text-xs">
                            <strong>Mobile:</strong> {currentAdminMobile}
                          </p>
                          <p className="text-xs">
                            <strong>Active Deliveries:</strong>{" "}
                            {shipments.length}
                          </p>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                )}

                {/* Render all shipments on map */}
                {shipments.map((shipment) => (
                  <div key={shipment.id}>
                    {/* Customer Marker */}
                    {shipment.customer.lat && shipment.customer.lng && (
                      <Marker
                        position={[
                          shipment.customer.lat,
                          shipment.customer.lng,
                        ]}
                        icon={customerIcon}
                      >
                        <Popup maxWidth={300}>
                          <div className="text-sm">
                            <div className="font-bold text-red-600 mb-2">
                              Customer
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs">
                                <strong>Name:</strong> {shipment.customer.name}
                              </p>
                              <p className="text-xs">
                                <strong>Mobile:</strong>{" "}
                                {shipment.customer.mobile}
                              </p>
                              <p className="text-xs">
                                <strong>Address:</strong>{" "}
                                {shipment.customer.address}
                              </p>
                              <p className="text-xs">
                                <strong>Landmark:</strong>{" "}
                                {shipment.customer.landmark}
                              </p>
                              <p className="text-xs font-semibold text-green-600 mt-2">
                                Fee: ₹{shipment.deliveryPrice}
                              </p>
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    )}

                    {/* Rider Marker */}
                    {shipment.acceptedRider && (
                      <Marker
                        position={[
                          shipment.acceptedRider.location.lat,
                          shipment.acceptedRider.location.lng,
                        ]}
                        icon={riderIcon}
                      >
                        <Popup maxWidth={300}>
                          <div className="text-sm">
                            <div className="font-bold text-green-600 mb-2">
                              Rider
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs">
                                <strong>Name:</strong>{" "}
                                {shipment.acceptedRider.name}
                              </p>
                              <p className="text-xs">
                                <strong>Mobile:</strong>{" "}
                                {shipment.acceptedRider.mobile}
                              </p>
                              <p className="text-xs">
                                <strong>Status:</strong> {shipment.status}
                              </p>
                              <p className="text-xs text-gray-500 mt-2">
                                Location updating live...
                              </p>
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    )}

                    {/* Route Lines */}
                    {currentAdminLocation &&
                      shipment.acceptedRider &&
                      shipment.customer.lat &&
                      shipment.customer.lng && (
                        <>
                          {/* Shop to Rider */}
                          <Polyline
                            positions={[
                              [
                                currentAdminLocation.latitude,
                                currentAdminLocation.longitude,
                              ],
                              [
                                shipment.acceptedRider.location.lat,
                                shipment.acceptedRider.location.lng,
                              ],
                            ]}
                            color="#3B82F6"
                            weight={3}
                            opacity={0.7}
                            dashArray="10, 5"
                          />
                          {/* Rider to Customer */}
                          <Polyline
                            positions={[
                              [
                                shipment.acceptedRider.location.lat,
                                shipment.acceptedRider.location.lng,
                              ],
                              [shipment.customer.lat, shipment.customer.lng],
                            ]}
                            color="#10B981"
                            weight={3}
                            opacity={0.7}
                            dashArray="10, 5"
                          />
                        </>
                      )}
                  </div>
                ))}
              </MapContainer>
            </div>
          </div>

          {/* Shipments List */}
          {shipments.length === 0 ? (
            <div className="px-4 mt-6">
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MapIcon className="w-10 h-10 text-gray-400" />
                </div>
                <p className="text-[15px] font-medium text-gray-900">
                  No active shipments
                </p>
                <p className="text-[13px] text-gray-500 mt-1">
                  Create a delivery to see it on the map
                </p>
              </div>
            </div>
          ) : (
            <div className="px-4 mt-4 space-y-3 pb-4">
              {shipments.map((shipment) => (
                <div
                  key={shipment.id}
                  onClick={() => setSelectedShipment(shipment)}
                  className={`bg-white rounded-xl border p-4 cursor-pointer transition-all ${
                    selectedShipment?.id === shipment.id
                      ? "border-[#FFCA28] shadow-md"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-[12px] font-mono text-gray-500">
                      Shipment #{shipment.id}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-1 rounded-full font-medium ${getStatusColor(
                        shipment.status
                      )}`}
                    >
                      {shipment.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-[12px]">👤</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-black truncate">
                          {shipment.customer.name}
                        </p>
                        <p className="text-[12px] text-gray-500">
                          {shipment.customer.mobile}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-[12px] text-gray-600">
                      <span className="flex-shrink-0">📍</span>
                      <span className="line-clamp-2">
                        {shipment.customer.landmark ||
                          shipment.customer.address}
                      </span>
                    </div>

                    {shipment.acceptedRider && (
                      <div className="flex items-center gap-2 bg-green-50 rounded-lg px-2 py-1.5">
                        <span className="text-[12px]">🏍️</span>
                        <span className="text-[12px] font-medium text-green-700">
                          {shipment.acceptedRider.name}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      <span className="text-[11px] text-gray-500">
                        {new Date(shipment.createdAt).toLocaleTimeString(
                          "en-IN",
                          { hour: "2-digit", minute: "2-digit" }
                        )}
                      </span>
                      <span className="text-[15px] font-bold text-green-600">
                        ₹{shipment.deliveryPrice}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM NAV */}
      <nav className="fixed bottom-0 left-0 right-0 z-[9999] h-[76px] bg-white rounded-t-2xl shadow-[0_-1px_12px_rgba(0,0,0,0.11)]">
        <div className="max-w-[439px] mx-auto h-full flex justify-around items-center">
          <button
            onClick={() => navigate("/shipment")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <Home size={22} strokeWidth={1.8} />
            <span className="mt-1">HOME</span>
          </button>

          <button
            onClick={() => navigate("/issues")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <ClipboardList size={22} strokeWidth={1.8} />
            <span className="mt-1">ISSUES</span>
          </button>

          <button
            onClick={() => navigate("/map")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <MapIcon size={22} strokeWidth={1.8} />
            <span className="mt-1">MAP</span>
          </button>

          <button
            onClick={() => navigate("/riders")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <Bike size={22} strokeWidth={1.8} />
            <span className="mt-1">RIDERS</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export default AllShipmentsMap;
