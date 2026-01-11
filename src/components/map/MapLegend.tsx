import { MapPin, Bike } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface MapLegendProps {
  availableRiders: number;
}

export default function MapLegend({ availableRiders }: MapLegendProps) {
  return (
    <div className="pointer-events-none absolute bottom-4 left-4 bg-white/95 backdrop-blur rounded-2xl shadow-lg p-4 z-[500] border border-gray-200">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <MapPin size={20} className="text-red-500" />
          <span className="text-sm text-gray-700">Pickup Location</span>
        </div>

        <div className="flex items-center gap-2">
          <MapPin size={20} className="text-blue-500" />
          <span className="text-sm text-gray-700">Drop Location</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bike size={20} className="text-green-500" />
            <span className="text-sm text-gray-700">Available Riders:</span>
          </div>
          <Badge variant={availableRiders > 0 ? "default" : "secondary"} className={availableRiders > 0 ? "bg-green-500" : ""}>
            {availableRiders}
          </Badge>
        </div>
      </div>
    </div>
  );
}

