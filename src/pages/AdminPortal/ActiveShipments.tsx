import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MapPin, Bike, Package, RefreshCw, AlertCircle } from 'lucide-react';
import { ShipmentAPI } from '@/lib/api';

interface Shipment {
  id: number;
  admin_mobile: string;
  admin_lat: number;
  admin_lng: number;
  admin_address?: string;
  customer_name: string;
  customer_mobile: string;
  customer_location_link: string;
  customer_address: string;
  customer_landmark: string;
  price: number;
  status: string;
  accepted_rider_id?: string;
  created_at: string;
}

interface RiderLocation {
  lat: number;
  lng: number;
}

interface ActiveShipmentsProps {
  onNavigate: (lat: number, lng: number) => void;
}

export default function ActiveShipments({ onNavigate }: ActiveShipmentsProps) {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [riderLocations, setRiderLocations] = useState<Record<string, RiderLocation>>({});

  const fetchShipments = async () => {
    try {
      setError(null);
      const data = await ShipmentAPI.getActive();
      setShipments(data || []);
      
      // Fetch rider locations for shipments with riders
      const ridersToFetch = data
        ?.filter((s: Shipment) => s.accepted_rider_id)
        .map((s: Shipment) => s.accepted_rider_id as string) || [];
      
      const uniqueRiders = [...new Set(ridersToFetch)] as string[];
      const locations: Record<string, RiderLocation> = {};
      
      await Promise.all(
        uniqueRiders.map(async (riderId: string) => {
          try {
            const riderData = await ShipmentAPI.getRiderLocation(riderId);
            locations[riderId] = { lat: riderData.lat, lng: riderData.lng };
          } catch (error) {
            console.error(`Failed to fetch location for rider ${riderId}:`, error);
          }
        })
      );
      
      setRiderLocations(locations);
    } catch (error) {
      console.error('Failed to fetch shipments:', error);
      setError(error instanceof Error ? error.message : 'Failed to load shipments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
    const interval = setInterval(fetchShipments, 5000);
    return () => clearInterval(interval);
  }, []);

  const parseLocationLink = (link: string): { lat: number; lng: number } | null => {
    try {
      const qMatch = link.match(/[?&]q=([0-9.-]+),([0-9.-]+)/);
      if (qMatch) {
        return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
      }
      const coordMatch = link.match(/([0-9.-]+),\s*([0-9.-]+)/);
      if (coordMatch) {
        return { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[2]) };
      }
      return null;
    } catch (error) {
      return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'assigned': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'in_transit': return 'bg-green-100 text-green-800 border-green-300';
      case 'delivered': return 'bg-gray-100 text-gray-800 border-gray-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (error) {
    return (
      <Card className="h-full rounded-2xl shadow-sm flex flex-col overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" /> Active Shipments
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={32} className="text-red-600" />
            </div>

            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Something went wrong
            </h3>

            <p className="text-gray-600 text-center mb-6 max-w-md text-sm">
              {error}
            </p>

            <Button onClick={fetchShipments} variant="outline">
              <RefreshCw size={16} className="mr-2" />
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="h-full rounded-2xl shadow-sm flex flex-col overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" /> Active Shipments
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-20" />
                </div>
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-3 w-full mb-3" />
                <div className="flex gap-2 mt-2">
                  <Skeleton className="h-8 flex-1" />
                  <Skeleton className="h-8 flex-1" />
                  <Skeleton className="h-8 flex-1" />
                </div>
                <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-12" />
                </div>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full rounded-2xl shadow-sm flex flex-col overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" /> Active Shipments ({shipments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto">
        {shipments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 h-full">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Package size={48} className="text-gray-400" />
            </div>

            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No active shipments
            </h3>

            <p className="text-gray-600 text-center mb-6 max-w-md text-sm">
              You don't have any active deliveries right now. Check back later or refresh to see updates.
            </p>

            <Button onClick={fetchShipments} size="lg">
              <RefreshCw size={20} className="mr-2" />
              Refresh
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {shipments.map((shipment) => {
              const dropLocation = parseLocationLink(shipment.customer_location_link);
              const riderLocation = shipment.accepted_rider_id 
                ? riderLocations[shipment.accepted_rider_id] 
                : null;

              return (
                <div
                  key={shipment.id}
                  className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-gray-900">#{shipment.id}</h4>
                    <Badge className={`text-xs px-2 py-0.5 rounded-full border ${getStatusColor(shipment.status)}`}>
                      {shipment.status}
                    </Badge>
                  </div>

                  <p className="text-sm text-gray-600 mb-1">{shipment.customer_name}</p>
                  <p className="text-xs text-gray-500 mb-3 truncate">{shipment.customer_landmark}</p>

                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      onClick={() => onNavigate(shipment.admin_lat, shipment.admin_lng)}
                    >
                      <MapPin size={12} className="mr-1" /> Pickup
                    </Button>

                    {dropLocation && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() => onNavigate(dropLocation.lat, dropLocation.lng)}
                      >
                        <MapPin size={12} className="mr-1" /> Drop
                      </Button>
                    )}

                    {shipment.accepted_rider_id && riderLocation && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() => onNavigate(riderLocation.lat, riderLocation.lng)}
                      >
                        <Bike size={12} className="mr-1" /> Rider
                      </Button>
                    )}
                  </div>

                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      {new Date(shipment.created_at).toLocaleTimeString()}
                    </span>
                    <span className="text-sm font-semibold text-green-600">₹{shipment.price}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
