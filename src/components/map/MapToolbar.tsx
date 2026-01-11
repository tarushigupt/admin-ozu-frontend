import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw } from "lucide-react";

export default function MapToolbar({ loading, onRefresh }: { loading: boolean; onRefresh: () => void }) {
  return (
    <>
      <div className="absolute top-2 left-2 z-[1000]">
        <Badge variant="secondary" className="bg-white/90 backdrop-blur">
          <RefreshCw size={12} className="mr-1 animate-spin" />
          Auto-refresh: 5s
        </Badge>
      </div>
      <div className="absolute top-4 left-4 z-[500] flex gap-2">
        <Button variant="secondary" className="rounded-2xl shadow" onClick={onRefresh}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Refresh
        </Button>
      </div>
    </>
  );
}

