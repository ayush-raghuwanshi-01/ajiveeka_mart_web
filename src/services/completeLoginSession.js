import { toast } from "react-toastify";
import { mergeGuestCartAfterLogin } from "./cartService";
import { fetchCartFromBackend } from "../store/cartSlice";

/**
 * Shared by password login and Login with OTP.
 * Stores the token, merges the guest cart, then routes by role.
 * Returns false when the cart merge fails and the session must not be kept.
 */
export async function completeLoginSession({ session, loginUser, dispatch, navigate, from }) {
  if (session?.token) sessionStorage.setItem("authToken", session.token);

  const isMerge = await mergeGuestCartAfterLogin();
  if (!isMerge) {
    sessionStorage.removeItem("authToken");
    toast.error("Cart sync failed. Please try login again.");
    return false;
  }

  await loginUser(session);
  dispatch(fetchCartFromBackend());

  const role = (session?.role || "").toUpperCase();
  toast.success("Login Successful!");
  if (role.includes("SERVICE_PROVIDER")) {
    navigate("/sp/dashboard");
    return true;
  }
  if (
    role.includes("DEPARTMENT") ||
    role.includes("ADMIN") ||
    role.includes("WAREHOUSE") ||
    role.includes("RURALMART") ||
    role.includes("SHG")
  ) {
    navigate("/admin");
    return true;
  }
  navigate(from || "/");
  return true;
}
