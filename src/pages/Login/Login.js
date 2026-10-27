import { useState, useContext, useEffect } from "react";
import { AuthContext } from "../../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { login, verifyLogin2fa, resendLogin2fa } from "../../services/authService";
import "./Login.css";
import { toast} from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useDispatch, useSelector } from "react-redux";
import { fetchCartFromBackend } from "../../store/cartSlice";
import api from "../../services/api";
import {
  FaUser, FaLock, FaEye, FaEyeSlash, FaHome, FaArrowRight, FaKey,
  FaShoppingBag, FaHeart, FaLeaf,
  FaShieldAlt, FaStar, FaTruck, FaHeadset,
} from "react-icons/fa";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;
const API_BASE_URL = process.env.REACT_APP_API_URL;

function generateCaptcha() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length))
  ).join("");
}

const LoginPage = () => {
  const isValidationNeeded = true;
  const location = useLocation();

  const [formData, setFormData] = useState({ username: "", password: undefined, captcha: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [captcha, setCaptcha] = useState(generateCaptcha);
  const [loading, setLoading] = useState(false);

  // 2FA step state
  const [pending2fa, setPending2fa] = useState(false);
  const [pendingUsername, setPendingUsername] = useState("");
  const [otp, setOtp] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  const navigate = useNavigate();
  const { loginUser } = useContext(AuthContext);
  const { items: cartItems } = useSelector((state) => state.cart);
  const dispatch = useDispatch();

  useEffect(() => {
    if (location.state?.reason === "inactivity") {
      toast.warning("Session expired due to inactivity. Please login again.");
    }

    // 401 from api.js interceptor => /login?reason=session_expired
    const params = new URLSearchParams(location.search);
    if (params.get("reason") === "session_expired") {
      toast.warning("Session expired. Please login again.", {
        toastId: "session-expired",
      });
      // remove query param so refresh does not show the toast again
      navigate("/login", { replace: true });
    }
  }, [location]);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const completeLogin = async (res) => {
    if (res.token) sessionStorage.setItem("authToken", res.token);
    loginUser(res);

    const guestCart = JSON.parse(localStorage.getItem("cart"));
    if (guestCart?.items?.length > 0) {
      const dto = { items: guestCart.items.map((i) => ({ inventoryId: i.id, quantity: i.quantity })) };
      try {
        const r = await api.post(`${API_BASE_URL}/mpmart/mergeCart`, dto);
        if (r.data.status) localStorage.removeItem("cart");
      } catch (err) { console.error("Error syncing cart:", err); }
    }

    dispatch(fetchCartFromBackend());
    console.log("cart items: " + cartItems);

    const role = (res.role || "").toUpperCase();
    if (role.includes("SERVICE_PROVIDER")) { toast.success("Login Successful!"); navigate("/sp/dashboard"); return; }
    if (role.includes("DEPARTMENT") || role.includes("ADMIN") || role.includes("WAREHOUSE") || role.includes("RURALMART") || role.includes("SHG")) {
      toast.success("Login Successful!");
      navigate("/admin");
    } else {
      toast.success("Login Successful!");
      navigate(location.state?.from || "/");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!formData.username.trim()) { toast.error("Please enter username."); return; }
    if (!formData.password?.trim()) { toast.error("Please enter password."); return; }
    if (!formData.captcha.trim() && isValidationNeeded) { toast.error("Please enter captcha."); return; }
    if (formData.captcha.trim().toUpperCase() !== captcha && isValidationNeeded) {
      toast.error("Invalid captcha. Please try again.");
      setCaptcha(generateCaptcha());
      setFormData({ ...formData, captcha: "" });
      return;
    }

    try {
      setLoading(true);
      const res = await login(formData.username.trim(), formData.password);

      if (res?.status === true && res?.data?.loginStep === "PENDING_2FA") {
        setPendingUsername(res.data.username || formData.username.trim());
        setPending2fa(true);
        setOtp("");
        setResendTimer(30);
        toast.success(res.message || "OTP sent to your registered mobile.");
        return;
      }

      if (res?.status === true && res?.data?.loginStep === "SUCCESS") {
        await completeLogin(res.data);
      } else {
        toast.error(res?.message || "Login failed.");
        setCaptcha(generateCaptcha());
        setFormData({ ...formData, captcha: "" });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed.");
      setCaptcha(generateCaptcha());
      setFormData({ ...formData, captcha: "" });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 4) {
      toast.error("Enter a valid OTP.");
      return;
    }
    if (!pendingUsername) {
      toast.error("Login session expired. Please login again.");
      setPending2fa(false);
      return;
    }

    try {
      setLoading(true);
      const res = await verifyLogin2fa(pendingUsername, otp);
      if (res?.status === true && res?.data?.loginStep === "SUCCESS") {
        setPending2fa(false);
        await completeLogin(res.data);
      } else {
        toast.error(res?.message || "Invalid OTP.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || !pendingUsername) return;
    try {
      setLoading(true);
      const res = await resendLogin2fa(pendingUsername);
      if (res?.status === true) {
        if (res.data?.username) setPendingUsername(res.data.username);
        setResendTimer(30);
        toast.success(res.message || "OTP resent successfully.");
      } else {
        toast.error(res?.message || "Failed to resend OTP.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setPending2fa(false);
    setPendingUsername("");
    setOtp("");
    setCaptcha(generateCaptcha());
    setFormData({ ...formData, captcha: "" });
  };

  return (
    <div className="lp-wrapper">

      {/* ══ BACKGROUND SECTION ══ */}
      <div
        className="lp-bg-section"
        style={{ backgroundImage: `url(${IMAGE_URL}/images/loginImage.jpg)` }}
      >
        <div className="lp-bg-overlay" />

        {/* ══ INNER ROW: left text  +  right floating card ══ */}
        <div className="lp-inner">

          {/* LEFT — overlaid on background image */}
          <div className="lp-left-content">

            {/* Brand */}
            <div className="lp-brand-row">
              <img
                src={`${IMAGE_URL}/images/logo4.png`}
                alt="Aajeevika Mart"
                className="lp-brand-logo"
                onClick={() => navigate("/")}
              />
            </div>

            {/* Hero */}
            <h1 className="lp-hero-heading">
              Empowering Women.<br />
              <span className="hi">Enriching Madhya Pradesh.</span>
            </h1>
            <p className="lp-hero-sub">
              Support local craftsmanship and sustainable livelihoods with every purchase.
            </p>

            {/* Features */}
            <ul className="lp-features">
              <li className="lp-feature-item">
                <div className="lp-fi-icon"><FaShoppingBag /></div>
                <div className="lp-fi-text">
                  <strong>Unique Handcrafted Products</strong>
                  <span>Made by skilled women artisans</span>
                </div>
              </li>
              <li className="lp-feature-item">
                <div className="lp-fi-icon"><FaHeart /></div>
                <div className="lp-fi-text">
                  <strong>Empowering Rural Communities</strong>
                  <span>Creating sustainable livelihoods</span>
                </div>
              </li>
              <li className="lp-feature-item">
                <div className="lp-fi-icon"><FaLeaf /></div>
                <div className="lp-fi-text">
                  <strong>Sustainable &amp; Natural</strong>
                  <span>Eco-friendly and responsibly sourced</span>
                </div>
              </li>
            </ul>
          </div>

          {/* RIGHT — floating white card */}
          <div className="lp-right-card">

            {/* Card logo */}
            <img
              src={`${IMAGE_URL}/images/aajeevika_logo_blue.png`}
              alt="Aajeevika Mart Logo"
              className="lp-card-logo"
              onClick={() => navigate("/")}
            />
            <p className="lp-card-title">Aajeevika Mart</p>
            <p className="lp-card-hint">
              {pending2fa ? "Enter OTP to complete login" : "Login to continue shopping"}
            </p>

            {!pending2fa ? (
            <form onSubmit={handleLogin}>

              {/* Username */}
              <div className="lp-form-group">
                <label className="lp-label">Username</label>
                <div className="lp-input-wrap">
                  <span className="lp-input-adorn"><FaUser /></span>
                  <input
                    className="lp-input"
                    type="text"
                    placeholder="Enter username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    autoComplete="username"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="lp-form-group">
                <div className="lp-label-row">
                  <label className="lp-label" style={{ marginBottom: 0 }}>Password</label>
                  <button type="button" className="lp-forgot-link" onClick={() => navigate("/forgotpassword")}>
                    Forgot Password?
                  </button>

                  <button type="button" className="lp-forgot-link" onClick={() => navigate("/loginwithotp")}>
                    Login with otp
                  </button>
                </div>
                <div className="lp-input-wrap">
                  <span className="lp-input-adorn"><FaLock /></span>
                  <input
                    className="lp-input"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={formData.password || ""}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    autoComplete="current-password"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="lp-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              {/* Captcha */}
              <div className="lp-form-group">
                <label className="lp-label">Captcha</label>
                <div className="lp-captcha-row">
                  <div className="lp-input-wrap lp-captcha-input">
                    <input
                      className="lp-input"
                      type="text"
                      placeholder="Enter captcha"
                      value={formData.captcha}
                      onChange={(e) => setFormData({ ...formData, captcha: e.target.value.toUpperCase() })}
                      maxLength={6}
                      disabled={loading}
                    />
                  </div>
                  <div className="lp-captcha-badge">{captcha}</div>
                  <button
                    type="button"
                    className="lp-refresh-btn"
                    onClick={() => { setCaptcha(generateCaptcha()); setFormData({ ...formData, captcha: "" }); }}
                    aria-label="Refresh captcha"
                  >↻</button>
                </div>
              </div>

              {/* Submit */}
              <button type="submit" className="lp-btn-primary" style={{ marginBottom: "0.6rem" }} disabled={loading}>
                {loading ? "Please wait..." : <>Login <FaArrowRight /></>}
              </button>

              <div className="lp-divider">OR</div>

              {/* Back to Home */}
              <button type="button" className="lp-btn-outline" style={{ marginBottom: "0.5rem" }} onClick={() => navigate("/")}>
                <FaHome /> Back to Home
              </button>

              {/* Sign up */}
              <p className="lp-signup-text">
                Don't have an account?{" "}
                <button type="button" className="lp-signup-link" onClick={() => navigate("/usertypeselection")}>
                  Sign up
                </button>
              </p>

            </form>
            ) : (
            <form onSubmit={handleVerifyOtp}>
              <div className="lp-form-group">
                <label className="lp-label">One-Time Password (OTP)</label>
                <div className="lp-input-wrap">
                  <span className="lp-input-adorn"><FaKey /></span>
                  <input
                    className="lp-input"
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (/^\d{0,6}$/.test(value)) setOtp(value);
                    }}
                    maxLength={6}
                    autoFocus
                    disabled={loading}
                  />
                </div>
              </div>

              <button type="submit" className="lp-btn-primary" style={{ marginBottom: "0.6rem" }} disabled={loading}>
                {loading ? "Verifying..." : <>Verify OTP <FaArrowRight /></>}
              </button>

              <button
                type="button"
                className="lp-btn-outline"
                style={{ marginBottom: "0.5rem" }}
                onClick={handleResendOtp}
                disabled={loading || resendTimer > 0}
              >
                {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : "Resend OTP"}
              </button>

              <button type="button" className="lp-forgot-link" onClick={handleBackToLogin} disabled={loading}>
                Back to Login
              </button>
            </form>
            )}
          </div>
        </div>
      </div>

      {/* ══ FOOTER ══ */}
      <div className="lp-footer">
        <div className="lp-footer-item">
          <div className="lp-footer-icon"><FaShieldAlt /></div>
          <div className="lp-footer-text"><strong>Secure Shopping</strong><span>Safe &amp; trusted platform</span></div>
        </div>
        <div className="lp-footer-item">
          <div className="lp-footer-icon"><FaStar /></div>
          <div className="lp-footer-text"><strong>Quality Assured</strong><span>100% quality products</span></div>
        </div>
        <div className="lp-footer-item">
          <div className="lp-footer-icon"><FaTruck /></div>
          <div className="lp-footer-text"><strong>Fast Delivery</strong><span>Across Madhya Pradesh</span></div>
        </div>
        <div className="lp-footer-item">
          <div className="lp-footer-icon"><FaHeadset /></div>
          <div className="lp-footer-text"><strong>24/7 Support</strong><span>We're here to help</span></div>
        </div>
      </div>

    </div>
  );
};

export default LoginPage;
