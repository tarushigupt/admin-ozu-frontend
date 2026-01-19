import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { Toaster } from "react-hot-toast";
import "./index.css";

// Load Google Maps API
const loadGoogleMapsAPI = () => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    console.warn(
      "⚠️ Google Maps API key not configured. Location search will not work."
    );
    console.warn("Please set VITE_GOOGLE_MAPS_API_KEY in your .env file");
    return;
  }

  if (!document.querySelector('script[src*="maps.googleapis.com"]')) {
    const script = document.createElement("script");
    // Use loading=async for best-practice loading per https://goo.gle/js-api-loading
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&loading=async&callback=Function.prototype`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      console.error(
        "❌ Failed to load Google Maps API. Please check your API key."
      );
    };
    document.head.appendChild(script);
  }
};

loadGoogleMapsAPI();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          background: "#fff",
          color: "#1F1F24",
          borderRadius: "12px",
          padding: "12px 16px",
          fontSize: "14px",
          fontWeight: "500",
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        },
        success: {
          iconTheme: {
            primary: "#10B981",
            secondary: "#fff",
          },
        },
        error: {
          iconTheme: {
            primary: "#EF4444",
            secondary: "#fff",
          },
        },
      }}
    />
  </React.StrictMode>
);
