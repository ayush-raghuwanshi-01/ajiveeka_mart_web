import React, { createContext, useContext, useState } from 'react';
import { useDispatch } from 'react-redux';
import { clearCart } from '../store/cartSlice';
import { useNavigate } from "react-router-dom";
import api from "./api";
// --- API Configuration (Kept from your original code) ---
// Auto-detect environment
// const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

// API Base (from .env or fallback)
const API_BASE = process.env.REACT_APP_API_URL;

// Single axios instance with cookies enabled (JSESSIONID)
// const api = axios.create({
//   baseURL: API_BASE,
//   withCredentials: true,
//   headers: { "Content-Type": "application/json" },
// });

//token based
// const api = axios.create({
//   baseURL: API_BASE,
//   headers: { "Content-Type": "application/json" },
// });

//commented interceptor here as we have it in api.js
// api.interceptors.response.use( 
//   (res) => res,
//   (err) => {
//     const data = err.response?.data;
//     const msg =
//       data?.message ||
//       data?.error ||
//       data?.messageCode ||
//       err.response?.statusText ||
//       err.message ||
//       "Request failed";
//     return Promise.reject(new Error(msg));
//   }
// );
// -----------------------------------------------------------


// --- API Export Functions (Kept from your original code) ---
// NOTE: I am keeping these simple API functions here,
// but the main application should use the logoutUser from the context.

//  Login (JSON)
// Normal login:     login(username, password)           → 2FA applies
// Forgot Password UI: login(username, otp, true)         → sends forgotPassword: "true", skips 2FA
export const login = async (username, password, isForgotPassword = false) => {
  const payload = { username, password };
  if (isForgotPassword) {
    payload.forgotPasswordFlow = "true";
  }

  const res = await api.post('/api/auth/user-login', payload);
  const data = res.data;
  const session = data?.data;

  // Only store token on full SUCCESS (not PENDING_2FA)
  //this condition will run in case of forgot password only
  if (data?.status === true && session?.loginStep === "SUCCESS") {
    const authHeader = res.headers['authorization'];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const rawToken = authHeader.substring(7);
      sessionStorage.setItem("authToken", rawToken);
    } else if (session.token) {
      sessionStorage.setItem("authToken", session.token);
    }
  }

  return data; // { status, message, data: { loginStep, username, userId, role, token? } }
};

//  Complete login after 2FA OTP (username + otp)
export const verifyLogin2fa = async (username, otp) => {
  const res = await api.post('/api/auth/verify-2fa', { username, otp });
  const data = res.data;
  const session = data?.data;

  if (data?.status === true && session?.loginStep === "SUCCESS") {
    const authHeader = res.headers['authorization'];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      sessionStorage.setItem("authToken", authHeader.substring(7));
    } else if (session.token) {
      sessionStorage.setItem("authToken", session.token);
    }
  }

  return data;
};

// Login with OTP: verify the code and issue a session. Does not change the password.
export const loginWithOtp = async (mobile, userId, otp) => {
  const res = await api.post('/api/auth/login-with-otp', { mobile, userId, otp });
  const data = res.data;
  const session = data?.data;

  if (data?.status === true && session?.loginStep === "SUCCESS") {
    const authHeader = res.headers['authorization'];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      sessionStorage.setItem("authToken", authHeader.substring(7));
    } else if (session.token) {
      sessionStorage.setItem("authToken", session.token);
    }
  }

  return data;
};

//  Resend 2FA OTP by username
export const resendLogin2fa = async (username) => {
  const res = await api.post('/api/auth/resend-2fa', { username });
  return res.data;
};

// ✅ Who am I? (session check)
export const me = async () => {
  const { data } = await api.get(`/api/auth/me`);
  // Dual-read: ApiResponse {status:true,data:LoginResponse} or legacy LoginResponse
  if (data && typeof data === "object" && "status" in data && typeof data.status === "boolean") {
    return data.data ?? { messageCode: "NOT_AUTHENTICATED", status: "FAIL" };
  }
  return data; // legacy: { messageCode, status:"SUCCESS"|"FAIL", ... }
};

// ✅ Logout (API Call only)
export const logout = async () => {
  try {
    const res = await api.post(`/api/auth/logout`);
    return res.data;
  } catch (e) {
    console.error("Logout API failed:", e);
  } finally {
    //  force cleanup
    //localStorage.removeItem("authToken");
    //localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("authToken");

  }
};


// export const logout = async () => {
//   const res = null;
//   // const { data } = await api.post(`/api/auth/logout`);
//   // return data; // { messageCode:"LOGOUT_SUCCESS", status:"SUCCESS" }
//   try {
//     res = await api.post(`/api/auth/logout`);
//   } finally {
//     localStorage.removeItem('authToken');
//   }
//   return res.data;
// };

export const fetchSidebar = async () => {
  const { data } = await api.get(`/api/nav/sidebar`);
  return data; // { status, messageCode, menus, submenus, options, additionalOptions }
};

// Backward-compat shim (optional)
export const getLoginStatus = async () => me();


// -----------------------------------------------------------
// --- Auth Context Implementation (The main update) ---
// -----------------------------------------------------------

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // User state is managed here
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch(); // Access Redux dispatch
  const navigate = useNavigate();
  // Helper to check session on initial load
  const checkSession = async () => {
    try {
      const data = await me();
      if (data.status === "SUCCESS") {
        setUser(data);
      } else {
        throw new Error("Session expired");
      }
    } catch {
      setUser(null);
      dispatch(clearCart());
      //navigate("/login", { replace: true });
      if (window.location.pathname !== "/login") {
        navigate("/login", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  };


  // Load session on mount
  React.useEffect(() => {
    checkSession();
  }, []);

  // Function to handle the full logout process (API + State Clearing)
  const logoutUser = async () => {
    try {
      await logout();
    } finally {
      setUser(null);
      
      dispatch(clearCart());
      localStorage.removeItem("guestCartItems");
      navigate("/login", { replace: true });
    }
  };

  // Function to handle login success
  const loginUser = async (username, password) => {
    const data = await login(username, password);
    if (data?.status === true && data?.data?.loginStep === "SUCCESS") {
      setUser(data.data);
    }
    return data;
  };

  const value = {
    user,
    loading,
    loginUser,
    logoutUser, // This is the function NavBar.js calls
  };

  // Show loading state or render children
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Backward-compat shim (optional)
// export const getLoginStatus = async () => me(); // This is already exported above