import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  withCredentials: true,
});

// TOKEN INTERCEPTOR — SINGLE SOURCE OF TRUTH
api.interceptors.request.use(
  (config) => {
    // const token = localStorage.getItem("authToken");
    const token = sessionStorage.getItem("authToken");
    console.log("[API INTERCEPTOR] token:", token);

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ---------------------------------------------------------------------------
// RESPONSE INTERCEPTOR — 401 (token expired / invalid) => clear session + /login
// ---------------------------------------------------------------------------

// Auth/session related keys cleared on session expiry (theme/lang are kept)
const SESSION_STORAGE_KEYS = ["authToken"];
const LOCAL_STORAGE_KEYS = [
  "user",
  "demography",
  "lastActivityTime",
  "cart",
  "orders",
];

// Guards against multiple parallel 401s triggering multiple redirects
let isRedirectingToLogin = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    
    const wasLoggedIn =
      !!sessionStorage.getItem("authToken") || !!localStorage.getItem("user");

    if (status === 401 && wasLoggedIn && !isRedirectingToLogin) {
      isRedirectingToLogin = true;

      SESSION_STORAGE_KEYS.forEach((k) => sessionStorage.removeItem(k));
      LOCAL_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
      window.location.replace(
        `${process.env.PUBLIC_URL || ""}/login?reason=session_expired`
      );
    }

    return Promise.reject(error);
  }
);

export {
  unwrapApiResponse,
  unwrapPageContent,
  unwrapPageData,
  unwrapDataTable,
  normalizeAdminList,
  isApiSuccess,
} from "../utils/apiResponse";

export default api;
