import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { RidersAPI } from "@/lib/api";
import type { PendingRider, ApprovedRider } from "@/types/riderApproval";
import "./index.css";
import { User, Phone, Calendar, CheckCircle, XCircle, AlertCircle, RefreshCw } from "lucide-react";
import { Home, Map, Bike, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import toast from 'react-hot-toast';
import Lottie from "lottie-react";
import riderAnimation from "@/assets/loader-rider.json";
const formatIST = (dateString: string) => {
  return new Date(dateString).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export default function RiderApprovalPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"pending" | "approved">("pending");
  const [pendingRiders, setPendingRiders] = useState<PendingRider[]>([]);
  const [approvedRiders, setApprovedRiders] = useState<ApprovedRider[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRider, setSelectedRider] = useState<PendingRider | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [processingRiders, setProcessingRiders] = useState<
    Set<string | number>
  >(new Set());
  const errorShownRef = useRef(false);
  

  // Fetch riders data
  const fetchRiders = async () => {
    try {
      // Fetch pending riders
      const pendingData = await RidersAPI.getPending();
      setPendingRiders(pendingData.riders || []);

      // Fetch approved riders
      const approvedData = await RidersAPI.getApproved();
      setApprovedRiders(approvedData.riders || []);
      
      // Reset error flag on success
      errorShownRef.current = false;
    } catch (error) {
      console.error("Error fetching riders:", error);
      
      // Show error toast only once
      if (!errorShownRef.current) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to load riders. Please check your connection.';
        toast.error(errorMessage);
        errorShownRef.current = true;
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiders();
    // Refresh every 30 seconds
    const interval = setInterval(fetchRiders, 30000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
  if (showEditModal) {
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.overflow = "auto";
  }

  return () => {
    document.body.style.overflow = "auto";
  };
}, [showEditModal]);


  // Approve rider
  const handleApprove = async (riderId: string | number) => {
    // Prevent multiple clicks
    if (processingRiders.has(riderId)) return;

    setProcessingRiders((prev) => new Set(prev).add(riderId));

    try {
      await RidersAPI.approve(riderId);
      fetchRiders(); // Refresh list
    } catch (error) {
      console.error("Error approving rider:", error);
      toast.error("❌ Failed to approve rider");
    } finally {
      setProcessingRiders((prev) => {
        const newSet = new Set(prev);
        newSet.delete(riderId);
        return newSet;
      });
    }
  };

  // Approve with name edit
 const handleApproveWithEdit = (rider: PendingRider) => {
  setSelectedRider(rider);
  setEditedName(rider.name);
  setShowEditModal(true);

  // ✅ AUTO SCROLL TO TOP
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
};

  const submitApprovalWithName = async () => {
    if (!editedName.trim()) {
       toast.error("Please enter a rider name");
      return;
    }

    if (!selectedRider) return;

    // Prevent multiple clicks
    if (processingRiders.has(selectedRider.id)) return;

    setProcessingRiders((prev) => new Set(prev).add(selectedRider.id));

    try {
      await RidersAPI.approve(selectedRider.id, editedName);
      setShowEditModal(false);
      fetchRiders();
    } catch (error) {
      console.error("Error approving rider:", error);
       toast.error("❌ Failed to approve rider");
    } finally {
      setProcessingRiders((prev) => {
        const newSet = new Set(prev);
        newSet.delete(selectedRider.id);
        return newSet;
      });
    }
  };

  // Reject rider
  const handleReject = async (riderId: string | number) => {
    // Prevent multiple clicks
    if (processingRiders.has(riderId)) return;

    setProcessingRiders((prev) => new Set(prev).add(riderId));

    try {
      await RidersAPI.reject(riderId);
      fetchRiders(); // Refresh list
    } catch (error) {
      console.error("Error rejecting rider:", error);
       toast.error("❌ Failed to reject rider");
    } finally {
      setProcessingRiders((prev) => {
        const newSet = new Set(prev);
        newSet.delete(riderId);
        return newSet;
      });
    }
  };
  function RiderLoading() {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Lottie animationData={riderAnimation} loop style={{ width: 180 }} />
      </div>
    );
  }

  if (loading) {
    return <RiderLoading />;
  }

  return (
    <>
    <div className="riders-approval-page  pb-[100px] ">
      <header className="px-4 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
         {/* OZU LOGO */}
            <div className="w-[109px] h-[46px] flex items-center cursor-pointer" onClick={() => navigate("/shipment")}>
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


       <div className="ai-title-row">
          <div className="ai-title-block">
            <h2 className="ai-title">Rider Management</h2>

            <p className="ai-subtitle">
              Approve or reject delivery riders
            </p>
          </div>

        </div>

  

      {/* Tabs */}
      <div className="pill-tabs">
        <button
          onClick={() => setActiveTab("pending")}
          className={activeTab === "pending" ? "pill active" : "pill"}
        >
          Pending Approval
        </button>
        <button
          onClick={() => setActiveTab("approved")}
          className={activeTab === "approved" ? "pill active" : "pill"}
        >
          Approved Rider
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === "pending" && (
          <PendingRidersTab
            riders={pendingRiders}
            onApprove={handleApprove}
            onApproveWithEdit={handleApproveWithEdit}
            onReject={handleReject}
            processingRiders={processingRiders}
          />
        )}

        {activeTab === "approved" && (
          <ApprovedRidersTab
            riders={approvedRiders}
            onRemove={handleReject}
            processingRiders={processingRiders}
          />
        )}
      </div>

      {/* Edit Name Modal */}
      {showEditModal && selectedRider && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Edit Rider Name</h2>
            <div className="form-group">
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">
                  Rider Full Name
                </label>

                <input
                 autoFocus
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  placeholder="Eg: Aditya Shrivastav"
                  className="name-input mt-1"
                />

                <p className="mt-1 text-[12px] text-gray-400">
                  This name will be visible to customers and used for
                  deliveries.
                </p>
              </div>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => setShowEditModal(false)}
                className="cancel-btn"
              >
                Cancel
              </button>
              <button onClick={submitApprovalWithName} className="approve-btn">
                ✅ Approve
              </button>
            </div>
          </div>
        </div>
      )}
     
    </div>
     {/* ===== BOTTOM NAV (FIGMA EXACT) ===== */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 h-[76px] bg-white rounded-t-2xl shadow-[0_-1px_12px_rgba(0,0,0,0.11)]">
        <div className="max-w-[439px] mx-auto h-full flex justify-around items-center">
          {/* HOME */}
          <button
            onClick={() => navigate("/shipment")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <Home size={22} strokeWidth={1.8} />
            <span className="mt-1">HOME</span>
          </button>

          {/* ISSUES */}
          <button
            onClick={() => navigate("/issues")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <ClipboardList size={22} strokeWidth={1.8} />
            <span className="mt-1">ISSUES</span>
          </button>

          {/* MAP */}
          <button
            onClick={() => navigate("/map")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <Map size={22} strokeWidth={1.8} />
            <span className="mt-1">MAP</span>
          </button>

          {/* RIDERS */}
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

// -------------------------
// Pending Riders Tab Component
// -------------------------
interface PendingRidersTabProps {
  riders: PendingRider[];
  onApprove: (riderId: string | number) => void;
  onApproveWithEdit: (rider: PendingRider) => void;
  onReject: (riderId: string | number) => void;
  processingRiders: Set<string | number>;
}

function PendingRidersTab({
  riders,
  onApprove,
  onApproveWithEdit,
  onReject,
  processingRiders,
}: PendingRidersTabProps) {
  if (riders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 min-h-[400px]">
        <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center mb-4">
          <User size={48} className="text-purple-500" />
        </div>

        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No pending riders
        </h3>

        <p className="text-gray-600 text-center mb-4 max-w-md text-sm">
          New riders who send "hi" on WhatsApp will appear here for approval.
        </p>

        <p className="text-xs text-gray-500 text-center max-w-md">
          Make sure your WhatsApp Business API is connected and riders have your number.
        </p>
      </div>
    );
  }

  return (
    <div className="mobile-list min-h-screen w-full bg-white pb-[100px] font-[DM Sans]">
      {riders.map((rider) => (
        <div 
          key={rider.id} 
          className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-100"
        >
          <div className="flex items-start gap-4">
            {/* Avatar with gradient */}
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
              {rider.name?.charAt(0).toUpperCase() || rider.contact.slice(-2)}
            </div>

            <div className="flex-1 min-w-0">
              {/* Name or fallback */}
              <h3 className="text-lg font-semibold text-gray-900 truncate">
                {rider.name || 'Rider #' + rider.contact.slice(-4)}
              </h3>

              {/* Phone */}
              <div className="flex items-center gap-2 text-gray-600 mt-1">
                <Phone size={14} className="flex-shrink-0" />
                <span className="text-sm truncate">{rider.contact}</span>
              </div>

              {/* WhatsApp ID */}
              <div className="flex items-center gap-2 text-gray-500 mt-1">
                <User size={14} className="flex-shrink-0" />
                <span className="text-xs truncate">WA: {rider.wa_id}</span>
              </div>

              {/* Joined date in IST */}
              <div className="flex items-center gap-2 text-gray-500 mt-1">
                <Calendar size={14} className="flex-shrink-0" />
                <span className="text-xs">
  Joined {formatIST(rider.createdAt)}
</span>

              </div>

              {/* Zone info if available */}
              {rider.zone && (
                <div className="text-xs text-gray-500 mt-1">
                  Zone: {rider.zone}
                </div>
              )}

              {/* Status badge */}
              <Badge 
                variant="secondary" 
                className="mt-2 bg-amber-100 text-amber-800 border-amber-200"
              >
                Pending Approval
              </Badge>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col gap-2 mt-4">
            <Button
              onClick={() => onApprove(rider.id)}
              className="w-full h-10 bg-green-500 hover:bg-green-600 text-white text-sm font-medium"
              disabled={processingRiders.has(rider.id)}
            >
              {processingRiders.has(rider.id) ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 inline-block mr-1"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle size={16} className="mr-1" />
                  Approve
                </>
              )}
            </Button>

            <Button
              onClick={() => onApproveWithEdit(rider)}
              variant="outline"
              className="w-full h-10 border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-medium"
              disabled={processingRiders.has(rider.id)}
            >
              Edit & Approve
            </Button>

            <Button
              onClick={() => onReject(rider.id)}
              variant="outline"
              className="w-full h-10 text-red-500 border-red-500 hover:bg-red-50 text-sm font-medium"
              disabled={processingRiders.has(rider.id)}
            >
              {processingRiders.has(rider.id) ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 inline-block mr-1"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  <XCircle size={16} className="mr-1" />
                  Reject
                </>
              )}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

// -------------------------
// Approved Riders Tab Component
// -------------------------
interface ApprovedRidersTabProps {
  riders: ApprovedRider[];
  onRemove: (riderId: string | number) => void;
  processingRiders: Set<string | number>;
}

function ApprovedRidersTab({
  riders,
  onRemove,
  processingRiders,
}: ApprovedRidersTabProps) {
  if (riders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 min-h-[400px]">
        <div className="w-24 h-24 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full flex items-center justify-center mb-4">
          <Bike size={48} className="text-green-500" />
        </div>

        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No approved riders yet
        </h3>

        <p className="text-gray-600 text-center mb-4 max-w-md text-sm">
          Once you approve riders from the pending list, they will appear here.
        </p>

        <p className="text-xs text-gray-500 text-center max-w-md">
          Approved riders can accept delivery requests and start working.
        </p>
      </div>
    );
  }

  return (
    <div className="riders-grid">
      {riders.map((rider) => (
        <div key={rider.id} className="rider-card approved">
          <div className="rider-header">
            <div className="flex items-center gap-3">
              <div className="rider-avatar approved">
                {rider.name.charAt(0).toUpperCase()}
              </div>

              <div className="rider-info">
                <h3>{rider.name}</h3>
                <p className="contact">{rider.contact}</p>
                <p className="wa-id">
  Joined: {formatIST(rider.createdAt)}
</p>
              </div>
            </div>

            <span className="busy-badge">Busy</span>
          </div>

          <div className="rider-details">
            <div className="detail-row">
              <span className="label">Zone:</span>
              <span className="value">{rider.zone || "Not set"}</span>
            </div>
            <div className="detail-row">
              <span className="label">Location:</span>
              <span className="value">
                {rider.hasLocation ? "📍 Tracked" : "📍 Not tracked"}
              </span>
            </div>
            <div className="detail-row">
              <span className="label">Joined:</span>
              <span className="value">
  {formatIST(rider.createdAt)}
</span>
            </div>
          </div>

          <div className="rider-actions">
            <button
              onClick={() => onRemove(rider.id)}
              className="btn-remove"
              disabled={processingRiders.has(rider.id)}
            >
              {processingRiders.has(rider.id) ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 inline-block mr-1"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Removing...
                </>
              ) : (
                "Remove Rider"
              )}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
