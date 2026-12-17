import { useState, useContext, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import "./Login.css";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";
import { AuthContext } from "../../context/AuthContext";
import { loginWithOtp } from "../../services/authService";
import { completeLoginSession } from "../../services/completeLoginSession";
import { INDIAN_MOBILE_REGEX, OTP_4_TO_6_REGEX } from "../../utils/validationConstants";
import {
  FaMobileAlt, FaKey, FaArrowRight, FaSignInAlt,
  FaShoppingBag, FaHeart, FaLeaf,
  FaShieldAlt, FaStar, FaTruck, FaHeadset,
} from "react-icons/fa";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;
const BASE_URL = process.env.REACT_APP_API_URL;

function generateCaptcha() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length))
  ).join("");
}

const LoginWithOTP = () => {
  const { t } = useTranslation();
  const { loginUser } = useContext(AuthContext);
  const dispatch = useDispatch();
  const location = useLocation();
  const [formData, setFormData] = useState({ mobileNumber: "", captchaText: "", selectedUserId: "" });
  // Pehle hardcode "QJN4" tha — ab random captcha (Login page jaisa)
  const [captchaCode, setCaptchaCode] = useState(generateCaptcha);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [usersList, setUsersList] = useState([]);
  const [usersFetched, setUsersFetched] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  // ── FETCH USERS ──
  const handleFetchUsers = async () => {
    setError(""); setMessage(""); setUsersList([]); setUsersFetched(false);
    if (!formData.mobileNumber) { setError("Mobile number is required"); return; }
    if (!INDIAN_MOBILE_REGEX.test(formData.mobileNumber)) {
      setError("Enter valid 10 digit mobile number starting with 6, 7, 8 or 9");
      return;
    }
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/mpmartv/getUsersByMobile`, { params: { mobile: formData.mobileNumber } });
      const data = response.data || {};
      const users = data?.data?.users ?? data.users;
      if (data.status && users?.length > 0) { setUsersList(users); setUsersFetched(true); toast.success("Users fetched successfully"); }
      else setError(data.message || "No users found");
    } catch (err) { console.error(err); setError(err.response?.data?.message || "Unable to fetch users"); }
    finally { setLoading(false); }
  };

  // ── SEND OTP ──
  const handleSendOtp = async () => {
    setError(""); setMessage("");
    if (!formData.mobileNumber) { setError("Mobile number is required"); return; }
    if (!formData.selectedUserId) { setError("Please select user"); return; }
    if (!formData.captchaText) { setError("Captcha is required"); return; }
    if (formData.captchaText.trim().toUpperCase() !== captchaCode) { setError("Invalid captcha"); setCaptchaCode(generateCaptcha()); setFormData({ ...formData, captchaText: "" }); return; }
    try {
      setLoading(true);
      const response = await fetch(`${BASE_URL}/mpmartv/sendOtpForgotPassword`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: formData.mobileNumber, userId: formData.selectedUserId }),
      });
      const data = await response.json();
      if (!response.ok) { setError("Failed to send OTP"); return; }
      // dual-read: envelope {status,message,data} or legacy {flag,successMessage}
      const ok = data.status === true || data.flag === true || data.data?.flag === true;
      const msg = data.message || data.successMessage || data.data?.successMessage || "OTP sent successfully";
      if (ok) {
        toast.success(msg);
        setOtpSent(true);
        setOtp("");
        setResendTimer(30);
      }
      else setError(msg || "Unable to send OTP");
    } catch (err) { console.error(err); setError("Server error. Please try again."); }
    finally { setLoading(false); }
  };

  // ── RESEND OTP (same endpoint as send; regenerates OTP + resets 10-min expiry) ──
  const handleResendOtp = async () => {
    if (resendTimer > 0 || loading) return;
    setError("");
    setMessage("");
    if (!formData.mobileNumber || !formData.selectedUserId) {
      setError("Please select user before resending OTP");
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(`${BASE_URL}/mpmartv/sendOtpForgotPassword`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: formData.mobileNumber, userId: formData.selectedUserId }),
      });
      const data = await response.json();
      if (!response.ok) { setError("Failed to resend OTP"); return; }
      const ok = data.status === true || data.flag === true || data.data?.flag === true;
      const msg = data.message || data.successMessage || data.data?.successMessage || "OTP resent successfully";
      if (ok) {
        toast.success(msg);
        setOtp("");
        setResendTimer(30);
      } else {
        setError(msg || "Unable to resend OTP");
        toast.error(msg || "Unable to resend OTP");
      }
    } catch (err) {
      console.error(err);
      setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── VERIFY OTP AND SIGN IN ──
  const handleVerifyOtp = async () => {
    setError(""); setMessage("");
    if (!otp || !OTP_4_TO_6_REGEX.test(otp.trim())) { toast.error("Enter valid OTP"); return; }
    try {
      setLoading(true);
      const res = await loginWithOtp(formData.mobileNumber, formData.selectedUserId, otp.trim());
      if (res?.status === true && res?.data?.loginStep === "SUCCESS") {
        await completeLoginSession({
          session: res.data,
          loginUser,
          dispatch,
          navigate,
          from: location.state?.from,
        });
        return;
      }
      const msg = res?.message || "Invalid OTP";
      setError(msg);
      toast.error(msg);
    } catch (err) {
      console.error("OTP Verify Error:", err);
      const msg = err.response?.data?.message || "Something went wrong. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally { setLoading(false); }
  };

  return (
    <div className="lp-wrapper">

      {/* BG SECTION */}
      <div
        className="lp-bg-section"
        style={{ backgroundImage: `url(${IMAGE_URL}/images/loginImage.jpg)` }}
      >
        <div className="lp-bg-overlay" />

        <div className="lp-inner">

          {/* LEFT */}
          <div className="lp-left-content">
            <div className="lp-brand-row">
              <img src={`${IMAGE_URL}/images/logo4.png`} alt="Aajeevika Mart" className="lp-brand-logo" onClick={() => navigate("/")} />
              <div className="lp-brand-name">
                <span className="top">Madhya Pradesh</span>
                <span className="mid">Aajeevika</span>
                <span className="bot">Mart</span>
              </div>
            </div>
            <h1 className="lp-hero-heading">Empowering Women.<br /><span className="hi">Enriching Madhya Pradesh.</span></h1>
            <p className="lp-hero-sub">Support local craftsmanship and sustainable livelihoods with every purchase.</p>
            <ul className="lp-features">
              <li className="lp-feature-item">
                <div className="lp-fi-icon"><FaShoppingBag /></div>
                <div className="lp-fi-text"><strong>Unique Handcrafted Products</strong><span>Made by skilled women artisans</span></div>
              </li>
              <li className="lp-feature-item">
                <div className="lp-fi-icon"><FaHeart /></div>
                <div className="lp-fi-text"><strong>Empowering Rural Communities</strong><span>Creating sustainable livelihoods</span></div>
              </li>
              <li className="lp-feature-item">
                <div className="lp-fi-icon"><FaLeaf /></div>
                <div className="lp-fi-text"><strong>Sustainable &amp; Natural</strong><span>Eco-friendly and responsibly sourced</span></div>
              </li>
            </ul>
          </div>

          {/* RIGHT CARD */}
          <div className="lp-right-card">
            <img src={`${IMAGE_URL}/images/logo4.png`} alt="Logo" className="lp-card-logo" onClick={() => navigate("/")} />
            <p className="lp-card-title">Aajeevika Mart</p>
            <p className="lp-card-subtitle">{t("ui.loginWithOtp")}</p>
            <p className="lp-card-hint">{t("ui.otpResetHint")}</p>

            {error && <div className="lp-alert lp-alert-danger">{error}</div>}
            {message && <div className="lp-alert lp-alert-success">{message}</div>}

            <form>

              {/* Mobile + Fetch */}
              <div className="lp-form-group">
                <label className="lp-label">{t("ui.mobileNumber")}</label>
                <div style={{ display: "flex", gap: "7px" }}>
                  <div className="lp-input-wrap" style={{ flex: 1 }}>
                    <span className="lp-input-adorn"><FaMobileAlt /></span>
                    <input
                      className="lp-input"
                      type="tel"
                      maxLength={10}
                      placeholder={t("ui.enterMobile")}
                      value={formData.mobileNumber}
                      onChange={(e) => {
                        setFormData({ ...formData, mobileNumber: e.target.value.replace(/\D/g, "") });
                        setUsersFetched(false); setUsersList([]); setOtpSent(false);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="lp-btn-primary"
                    style={{ width: "auto", padding: "9px 14px", flexShrink: 0 }}
                    onClick={handleFetchUsers}
                    disabled={loading}
                  >
                    {loading ? "…" : "Fetch"}
                  </button>
                </div>
              </div>

              {/* User dropdown */}
              {usersFetched && (
                <div className="lp-form-group">
                  <label className="lp-label">{t("ui.selectUser")}</label>
                  <select
                    className="lp-select"
                    value={formData.selectedUserId}
                    onChange={(e) => setFormData({ ...formData, selectedUserId: e.target.value })}
                  >
                    <option value="">-- Select User --</option>
                    {usersList.map((user, index) => (
                      <option key={index} value={user.userId}>{user.username} ({user.role})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Captcha */}
              {usersFetched && (
                <div className="lp-form-group">
                  <label className="lp-label">{t("ui.captcha")}</label>
                  <div className="lp-captcha-row">
                    <div className="lp-input-wrap lp-captcha-input">
                      <input
                        className="lp-input"
                        type="text"
                        placeholder={t("ui.enterCaptcha")}
                        value={formData.captchaText}
                        onChange={(e) => setFormData({ ...formData, captchaText: e.target.value })}
                        maxLength={6}
                      />
                    </div>
                    <div className="lp-captcha-badge">{captchaCode}</div>
                    <button type="button" className="lp-refresh-btn" onClick={() => { setCaptchaCode(generateCaptcha()); setFormData({ ...formData, captchaText: "" }); }} aria-label="Refresh captcha">↻</button>
                  </div>
                </div>
              )}

              {/* OTP */}
              {otpSent && (
                <div className="lp-form-group">
                  <label className="lp-label">{t("ui.otp")}</label>
                  <div className="lp-input-wrap">
                    <span className="lp-input-adorn"><FaKey /></span>
                    <input
                      className="lp-input"
                      type="text"
                      maxLength={6}
                      placeholder={t("ui.enterOtp")}
                      value={otp}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (/^\d{0,6}$/.test(value)) setOtp(value);
                      }}
                    />
                  </div>
                  <div style={{ marginTop: "0.5rem", textAlign: "right" }}>
                    <button
                      type="button"
                      className="lp-link-btn"
                      style={{
                        background: "none",
                        border: "none",
                        color: resendTimer > 0 || loading ? "#999" : "#0d6efd",
                        cursor: resendTimer > 0 || loading ? "not-allowed" : "pointer",
                        padding: 0,
                        fontSize: "0.9rem",
                      }}
                      disabled={loading || resendTimer > 0}
                      onClick={handleResendOtp}
                    >
                      {resendTimer > 0
                        ? (t("ui.resendIn", { seconds: resendTimer }) || `Resend OTP in ${resendTimer}s`)
                        : (t("ui.resendOtp") || "Resend OTP")}
                    </button>
                  </div>
                </div>
              )}

              {/* Action button */}
              {usersFetched && (
                <button
                  type="button"
                  className="lp-btn-primary"
                  style={{ marginBottom: "0.6rem" }}
                  disabled={loading}
                  onClick={otpSent ? handleVerifyOtp : handleSendOtp}
                >
                  {loading ? (otpSent ? t("ui.verifying") : t("ui.sending")) : (otpSent ? t("ui.verifyOtp") : t("ui.sendOtp"))} <FaArrowRight />
                </button>
              )}

              <div className="lp-divider">OR</div>

              <button type="button" className="lp-btn-outline" onClick={() => navigate("/login")}>
                <FaSignInAlt /> {t("ui.backToLogin")}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="lp-footer">
        <div className="lp-footer-item"><div className="lp-footer-icon"><FaShieldAlt /></div><div className="lp-footer-text"><strong>Secure Shopping</strong><span>Safe &amp; trusted platform</span></div></div>
        <div className="lp-footer-item"><div className="lp-footer-icon"><FaStar /></div><div className="lp-footer-text"><strong>Quality Assured</strong><span>100% quality products</span></div></div>
        <div className="lp-footer-item"><div className="lp-footer-icon"><FaTruck /></div><div className="lp-footer-text"><strong>Fast Delivery</strong><span>Across Madhya Pradesh</span></div></div>
        <div className="lp-footer-item"><div className="lp-footer-icon"><FaHeadset /></div><div className="lp-footer-text"><strong>24/7 Support</strong><span>We're here to help</span></div></div>
      </div>

    
    </div>
  );
};

export default LoginWithOTP;
