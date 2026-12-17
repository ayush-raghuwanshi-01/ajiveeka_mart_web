import React, { createContext, useState, useEffect, useContext } from "react";
// import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { clearCart } from "../store/cartSlice";
import { clearCurrentOrder } from "../store/orderSlice";
import { wipeOrderHistory } from '../store/orderSlice';
import api from "../services/api";

export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);
const INACTIVITY_LIMIT =  20 * 60 * 1000; //30 mins
const LAST_ACTIVITY_KEY = "lastActivityTime";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [demography, setDemography] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const API_BASE_URL = process.env.REACT_APP_API_URL;
const updateLastActivity = () => {
  localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
};
  // 🔹 Load user & demography on initial mount
 useEffect(() => {
  const savedUser = localStorage.getItem("user");

  if (savedUser) {
    const parsed = JSON.parse(savedUser);
    setUser(parsed);
    updateLastActivity();
    fetchDemographyDetails();
  }

  setLoading(false);
}, []);


  // 🔹 Fetch demography details (user level, district, etc.)
  // const fetchDemographyDetails = async () => {
  //   try {
  //     const res = await api.get(`${API_BASE_URL}/department/fetchDemographyTypeDetails`);

  //     if (res.ok) {
  //       const data = await res.json();
  //       setDemography(data);
  //       localStorage.setItem("demography", JSON.stringify(data));
  //     } else {
  //       console.error("Failed to fetch demography details");
  //     }
  //   } catch (err) {
  //     console.error("Demography fetch error:", err);
  //   }
  // };

 

  const fetchDemographyDetails = async () => {
  try {
    const res = await api.get(
      `${API_BASE_URL}/department/fetchDemographyTypeDetails`
    );

    if (res.status === 200 && res.data) {
      const { unwrapApiResponse } = await import("../utils/apiResponse");
      let payload = res.data;
      try {
        payload = unwrapApiResponse(res.data);
      } catch {
        payload = res.data;
      }
      // Dual-read: enveloped data or legacy bare bean
      const demography =
        payload && typeof payload === "object" && !("status" in payload)
          ? payload
          : res.data?.data ?? res.data;

      setDemography(demography || null);
      localStorage.setItem("demography", JSON.stringify(demography || null));
    } else {
      // 🔹 SHG case OR empty response
      console.warn("No demography for this user (SHG case)");

      setDemography(null);
      localStorage.setItem("demography", JSON.stringify(null));
    }
  } catch (err) {
    // 🔹 SHG users → demography not applicable
    console.warn("Demography not applicable, setting null");

    setDemography(null);
    localStorage.setItem("demography", JSON.stringify(null));
  }
};

  // 🔹 Login
  const loginUser = async (userData) => {
  setUser(userData);
  localStorage.setItem("user", JSON.stringify(userData));
  updateLastActivity(); // 🔥 important
  await fetchDemographyDetails();
};

  // 🔹 Logout
const logoutUser = async (reason = "manual") => {
  console.log("context - logoutuser called", reason);
  try {
    await api.post(`${API_BASE_URL}/api/auth/logout`, {});
  } catch (err) {
    console.error("Logout API failed:", err);
  } finally {
    setUser(null);
    setDemography(null);
    localStorage.removeItem("user");
    sessionStorage.removeItem("authToken");
    localStorage.removeItem("demography");
    localStorage.removeItem(LAST_ACTIVITY_KEY);

    dispatch(clearCart());
    dispatch(wipeOrderHistory());

    navigate("/login", {
      state: {
        reason, // 🔥 pass logout reason
      },
      replace: true,
    });
  }
};

useEffect(() => {
  const events = ["click", "mousemove", "keydown", "scroll", "touchstart"];

  const handleActivity = () => {
    updateLastActivity();
  };

  events.forEach((event) =>
    window.addEventListener(event, handleActivity)
  );

  return () => {
    events.forEach((event) =>
      window.removeEventListener(event, handleActivity)
    );
  };
}, []);
useEffect(() => {
  if (!user) return;

  const interval = setInterval(() => {
    const lastActivity = localStorage.getItem(LAST_ACTIVITY_KEY);

    if (lastActivity) {
      const inactiveTime = Date.now() - Number(lastActivity);

     if (inactiveTime >= INACTIVITY_LIMIT) {
  console.warn("Auto logout due to inactivity");
  logoutUser("inactivity"); // 🔥 important
}
    }
  }, 60 * 1000); // check every 1 minute

  return () => clearInterval(interval);
}, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        demography,        // 🔹 Now globally available
        loginUser,
        logoutUser,
        loading,
        fetchDemographyDetails, // optional, if needed elsewhere
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
