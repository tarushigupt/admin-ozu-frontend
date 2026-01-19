import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";
import AddressManager from "../../components/AddressManager";
import Lottie from "lottie-react";
import riderAnimation from "@/assets/loader-rider.json";
import { Pencil, Home, Map, ClipboardList, Bike, CheckCircle, AlertCircle, LogOut, QrCode } from "lucide-react";

import "./AdminProfile.css";

interface AdminProfile {
  mobile: string;
  name: string;
  shopName?: string;
}

export default function AdminProfile() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  const [profile, setProfile] = useState<AdminProfile>({
    mobile: user?.user_metadata?.mobile || "",
    name: user?.user_metadata?.name || "",
    shopName: "",
  });

  useEffect(() => {
    if (user) loadProfile();
  }, [user]);

  // Prevent body scroll when modals are open
  useEffect(() => {
    if (isEditOpen || showSignOutConfirm) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isEditOpen, showSignOutConfirm]);

  const loadProfile = async () => {
    if (!user) return;
    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from("admins")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;

      if (data) {
        setProfile({
          mobile: data.mobile,
          name: data.name,
          shopName: data.shop_name || "",
        });
        // Save to localStorage for map page
        if (data.mobile) {
          localStorage.setItem('adminMobile', data.mobile);
        }
      }
    } catch {
      setMessage({ type: "error", text: "Failed to load profile" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    if (!profile.name) {
      setMessage({ type: "error", text: "Your name is required" });
      return;
    }

    if (!profile.mobile) {
      setMessage({ type: "error", text: "Mobile number is required" });
      return;
    }

    setIsSaving(true);
    setMessage(null);

    try {
      const { error } = await supabase.from("admins").upsert(
        {
          user_id: user.id,
          mobile: profile.mobile,
          name: profile.name,
          email: user.email || null,
          shop_name: profile.shopName || null,
        },
        { onConflict: "user_id" }
      );

      if (error) throw error;

      // Save to localStorage for map page
      if (profile.mobile) {
        localStorage.setItem('adminMobile', profile.mobile);
      }

      setMessage({
        type: "success",
        text: "✅ Profile saved successfully!",
      });
      setIsEditOpen(false);
    } catch {
      setMessage({
        type: "error",
        text: "Failed to save profile. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const handleSignOut = () => {
    setShowSignOutConfirm(true);
  };

 function RiderLoading() {
  return (
    <div className="ap-loading-screen">
      <Lottie animationData={riderAnimation} loop style={{ width: 180 }} />
    </div>
  );
}


  if (isLoading) {
    return <RiderLoading />;
  }

  return (
    <>
    <div className="ap-root pb-[100px]">
      {/* HEADER */}
      <header className="px-4 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-[109px] h-[46px] flex items-center cursor-pointer" onClick={() => navigate("/shipment")}>
            <img
              src="/ozu-logo.png"
              alt="OZU"
              className="h-[32px] w-auto object-contain"
            />
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-[8px] bg-red-500 text-white hover:bg-red-600 transition-colors"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </header>

      {/* PROFILE */}
      <div className="ap-profile px-4 mt-4 flex items-center justify-between">
        <div className="ap-profile-left flex items-center gap-3">
          <img
            src="/ava2.png"
            alt="Avatar"
            className="ap-avatar w-[64px] h-[64px] rounded-full"
          />
          <div>
            <p className="ap-name text-[16px] font-semibold text-black">
              {profile.name}
            </p>
            <p className="ap-joined text-[12px] text-gray-500">
              Joined : 15 Dec 2025
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsEditOpen(true)}
          className="ap-edit-btn w-[101px] h-[32px] flex items-center justify-center gap-2 rounded-[8px] border border-[#EAE6E6] bg-[#F3F3F3] text-[14px] text-black"
        >
          <Pencil className="w-4 h-4 text-black" />
          Edit
        </button>
      </div>

      {/* MESSAGE */}
      {message && (
        <div className="ap-message px-4 mt-4">
          <div
            className={`ap-message-box flex items-center gap-2 p-3 rounded ${
              message.type === "success" ? "ap-msg-success" : "ap-msg-error"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            {message.text}
          </div>
        </div>
      )}

      <div className="ap-center">
        {/* INVITE RIDERS CARD */}
        <div className="ap-invite-card mt-5 w-full h-[192px] rounded-[16px] border border-[#E3E3E3] bg-[#EFEFEF] px-6 py-6 flex flex-col items-center justify-center text-center">
          <p className="ap-invite-title mx-auto w-full max-w-[339px] h-[26px] text-[22px] font-bold leading-[120%] tracking-[-0.02em] text-center text-black">
            Invite Riders to your shop
          </p>
          <p className="ap-invite-sub mt-1 text-[13px] font-bold leading-[120%] text-gray-600">
            Send this unique QR code to rider
          </p>

          <button
            onClick={() => navigate("/tenant-settings")}
            className="ap-join-btn mx-auto mt-4 flex h-[60px] w-full max-w-[301.36px] items-center justify-center rounded-full border border-[#FFDBD8] bg-[#FFCA28] font-semibold text-black"
          >
            <QrCode className="mr-2 h-4 w-4" />
            View Join Code
          </button>
        </div>

        {/* ADDRESS MANAGER */}
        <div className="mt-4">
          <AddressManager />
        </div>
      </div>

      {/* FOOTER TEXT */}
      <div className="mt-6 flex justify-center">
        <p className="text-[12px] text-gray-500">
          Made with <span className="text-red-500">❤️</span> in India
        </p>
      </div>

      {/* FOOTER IMAGE */}
      <img
        src="/7606758_3700324.jpg"
        alt="Delivery"
        className="mt-4 w-full opacity-20 block mb-4"
      />

      {/* SIGN OUT CONFIRMATION POPUP */}
      {showSignOutConfirm && (
        <>
          <div className="ap-backdrop fixed inset-0 bg-black/60 z-[60]" onClick={() => setShowSignOutConfirm(false)} />

          <div className="ap-modal-wrap fixed inset-0 z-[70] flex items-center justify-center px-4">
            <div className="w-full max-w-[380px] bg-white rounded-[20px] p-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <LogOut size={32} className="text-red-500" />
                </div>
                
                <h2 className="text-[18px] font-semibold text-gray-900 mb-2">
                  Sign Out?
                </h2>
                
                <p className="text-[14px] text-gray-600 mb-6">
                  Are you sure you want to sign out of your account?
                </p>

                <div className="flex gap-3 w-full">
                  <button
                    onClick={() => setShowSignOutConfirm(false)}
                    className="flex-1 h-[48px] rounded-[8px] border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  
                  <button
                    onClick={confirmSignOut}
                    className="flex-1 h-[48px] rounded-[8px] bg-red-500 text-white font-medium hover:bg-red-600 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* EDIT PROFILE POPUP */}
      {isEditOpen && (
        <>
          <div className="ap-backdrop fixed inset-0 bg-black/60 z-[60]" onClick={() => setIsEditOpen(false)} />

          <div className="ap-modal-wrap fixed inset-0 z-[70] flex items-center justify-center px-4">
            <div className="w-full max-w-[360px] bg-white rounded-[16px] p-5 max-h-[90vh] overflow-y-auto shadow-xl">
              <h2 className="text-center font-semibold text-[15px] mb-4">
                Basic Information
              </h2>

              <input
                className="w-full h-[44px] border border-gray-300 rounded-lg px-3 mb-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#FFCA28]"
                placeholder="Your Name"
                value={profile.name}
                onChange={(e) =>
                  setProfile({ ...profile, name: e.target.value })
                }
              />

              <input
                className="w-full h-[44px] border border-gray-300 rounded-lg px-3 mb-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#FFCA28]"
                placeholder="+91 Phone Number"
                value={profile.mobile}
                onChange={(e) =>
                  setProfile({ ...profile, mobile: e.target.value })
                }
              />

              <input
                className="w-full h-[44px] border border-gray-200 rounded-lg px-3 mb-3 bg-gray-50 text-[14px] text-gray-500"
                value={user?.email || ""}
                disabled
              />

              <input
                className="w-full h-[44px] border border-gray-300 rounded-lg px-3 mb-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#FFCA28]"
                placeholder="Store Name (Optional)"
                value={profile.shopName || ""}
                onChange={(e) =>
                  setProfile({ ...profile, shopName: e.target.value })
                }
              />

              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full h-[44px] bg-[#FFCA28] rounded-full font-semibold text-[15px] hover:bg-[#FFD54F] transition-colors"
              >
                {isSaving ? "Saving…" : "Done"}
              </button>

              <button
                onClick={() => setIsEditOpen(false)}
                className="w-full mt-2 py-2 text-[13px] text-gray-500 hover:text-gray-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </>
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
