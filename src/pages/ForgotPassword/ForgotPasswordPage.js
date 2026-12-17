import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";
import {
  FaMobileAlt, FaKey, FaLock, FaEye, FaEyeSlash, FaArrowRight, FaSignInAlt,
  FaShoppingBag, FaHeart, FaLeaf,
  FaShieldAlt, FaStar, FaTruck, FaHeadset,
} from "react-icons/fa";
import api from "../../services/api";
import { useTranslation } from "react-i18next";
import "../Login/Login.css";
import {
  INDIAN_MOBILE_REGEX,
  OTP_4_TO_6_REGEX,
  STRONG_PASSWORD_REGEX,
  STRONG_PASSWORD_MESSAGE,
  rejectPasswordSameAsIdentifiers,
} from "../../utils/validationConstants";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;

function generateCaptcha() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length))
  ).join("");
}

const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [captchaInput, setCaptchaInput] = useState("");
  const [captcha, setCaptcha] = useState(generateCaptcha);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userFetched, setUserFetched] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const navigate = useNavigate();

  const validateMobile = (m) => INDIAN_MOBILE_REGEX.test(m);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const fetchUsers = async () => {
    if (!validateMobile(mobile)) {
      toast.error("Enter valid 10-digit mobile number starting with 6, 7, 8 or 9");
      return;
    }
    try {
      setLoading(true);
      const res = await api.get(
        `${process.env.REACT_APP_API_URL}/mpmartv/getUsersByMobile?mobile=${mobile}`
      );
      const body = res.data || {};
      const users = body?.data?.users ?? body.users;
      if (body.status) { setUsers(users || []); setUserFetched(true); }
      else toast.error(body.message);
    } catch { toast.error("Error fetching users"); }
    finally { setLoading(false); }
  };

  const handleSendOtp = async () => {
    if (!selectedUser) { toast.error("Please select a user"); return; }
    // Captcha pehle sirf dikhta tha, verify nahi hota tha — ab asal check
    if (!captchaInput.trim()) { toast.error("Please enter captcha."); return; }
    if (captchaInput.trim().toUpperCase() !== captcha) {
      toast.error("Invalid captcha. Please try again.");
      setCaptcha(generateCaptcha());
      setCaptchaInput("");
      return;
    }
    try {
      setLoading(true);
      const params = new URLSearchParams({ userId: selectedUser.userId }).toString();
      const response = await api.get(
        `${process.env.REACT_APP_API_URL}/mpmartv/generateOtpForLogin?${params}`
      );
      const result = response.data;
      if (result.status) {
        setMessage("OTP sent successfully!");
        setError("");
        setOtpSent(true);
        setOtp("");
        setResendTimer(30);
      }
      else setError(result.message || "Error sending OTP");
    } catch { setError("Error sending OTP"); }
    finally { setLoading(false); }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || loading || !selectedUser) return;
    setError("");
    setMessage("");
    try {
      setLoading(true);
      const params = new URLSearchParams({ userId: selectedUser.userId }).toString();
      const response = await api.get(
        `${process.env.REACT_APP_API_URL}/mpmartv/generateOtpForLogin?${params}`
      );
      const result = response.data;
      if (result.status) {
        toast.success(result.message || "OTP resent successfully");
        setMessage("OTP resent successfully!");
        setOtp("");
        setResendTimer(30);
      } else {
        const msg = result.message || "Failed to resend OTP";
        setError(msg);
        toast.error(msg);
      }
    } catch {
      setError("Failed to resend OTP");
      toast.error("Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    setError(""); setMessage("");
    if (!selectedUser) { toast.error("Please select a user"); return; }
    if (!otp || !OTP_4_TO_6_REGEX.test(otp.trim())) { toast.error("Enter a valid OTP."); return; }
    if (!newPassword || !confirmPassword) { toast.error("Enter the new password."); return; }
    if (newPassword !== confirmPassword) { toast.error("New password and confirm password do not match."); return; }
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      toast.error(STRONG_PASSWORD_MESSAGE);
      return;
    }
    const sameIdErr = rejectPasswordSameAsIdentifiers(newPassword, { mobile });
    if (sameIdErr) {
      toast.error(sameIdErr);
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/api/auth/forgot-password/reset", {
        mobile,
        userId: selectedUser.userId,
        otp: otp.trim(),
        newPassword,
        confirmPassword,
      });
      if (res?.data?.status === true) {
        toast.success(res.data.message || "Password updated successfully");
        navigate("/login");
        return;
      }
      const msg = res?.data?.message || "Unable to reset password";
      setError(msg);
      toast.error(msg);
    } catch (err) {
      console.error("Forgot password reset error:", err);
      const msg = err.response?.data?.message || "Unable to reset password. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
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
              {/* <div className="lp-brand-name">
                <span className="top">Madhya Pradesh</span>
                <span className="mid">Aajeevika</span>
                <span className="bot">Mart</span>
              </div> */}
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
            <img src={`${IMAGE_URL}/images/aajeevika_logo_blue.png`} alt="Logo" className="lp-card-logo" onClick={() => navigate("/")} />
            <p className="lp-card-title">Aajeevika Mart</p>
            <p className="lp-card-subtitle">{t("ui.forgotTitle")}</p>
            <p className="lp-card-hint">{otpSent ? t("ui.forgotNewPasswordHint") : t("ui.forgotHint")}</p>

            {error && <div className="lp-alert lp-alert-danger">{error}</div>}
            {message && <div className="lp-alert lp-alert-success">{message}</div>}

            <form onSubmit={handleSetPassword}>

              {/* Mobile + Fetch */}
              <div className="lp-form-group">
                <label className="lp-label">{t("ui.mobileNumber")}</label>
                <div style={{ display: "flex", gap: "7px" }}>
                  <div className="lp-input-wrap" style={{ flex: 1 }}>
                    <span className="lp-input-adorn"><FaMobileAlt /></span>
                    <input
                      className="lp-input"
                      type="text"
                      maxLength={10}
                      placeholder={t("ui.enterMobile10")}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/[^0-9]/g, ""))}
                      disabled={otpSent}
                    />
                  </div>
                  <button
                    type="button"
                    className="lp-btn-primary"
                    style={{ width: "auto", padding: "9px 14px", flexShrink: 0 }}
                    onClick={fetchUsers}
                    disabled={loading}
                  >
                    {loading ? "…" : t("ui.fetch")}
                  </button>
                </div>
              </div>

              {/* User dropdown */}
              {userFetched && !otpSent && (
                <div className="lp-form-group">
                  <label className="lp-label">{t("ui.selectUser")}</label>
                  <select
                    className="lp-select"
                    value={selectedUser?.userId || ""}
                    onChange={(e) => setSelectedUser(users.find((u) => String(u.userId) === e.target.value))}
                  >
                    <option value="">-- Select User --</option>
                    {users.map((u) => (
                      <option key={u.userId} value={u.userId}>{u.username} ({u.role})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Captcha */}
              {userFetched && !otpSent && (
                <div className="lp-form-group">
                  <label className="lp-label">{t("ui.captcha")}</label>
                  <div className="lp-captcha-row">
                    <div className="lp-input-wrap lp-captcha-input">
                      <input
                        className="lp-input"
                        type="text"
                        placeholder={t("ui.enterCaptcha")}
                        value={captchaInput}
                        onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                        maxLength={6}
                      />
                    </div>
                    <div className="lp-captcha-badge">{captcha}</div>
                    <button type="button" className="lp-refresh-btn" onClick={() => setCaptcha(generateCaptcha())} aria-label="Refresh captcha">↻</button>
                  </div>
                </div>
              )}

              {otpSent && (
                <>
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
                        onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                      />
                    </div>
                    <div style={{ marginTop: "0.5rem", textAlign: "right" }}>
                      <button
                        type="button"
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
                  <div className="lp-form-group">
                    <label className="lp-label">{t("ui.newPassword")}</label>
                    <div className="lp-input-wrap">
                      <span className="lp-input-adorn"><FaLock /></span>
                      <input
                        className="lp-input"
                        type={showNewPassword ? "text" : "password"}
                        placeholder={t("ui.newPassword")}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="lp-eye-btn"
                        onClick={() => setShowNewPassword((v) => !v)}
                        aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                      >
                        {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>
                  <div className="lp-form-group">
                    <label className="lp-label">{t("ui.confirmPassword")}</label>
                    <div className="lp-input-wrap">
                      <span className="lp-input-adorn"><FaLock /></span>
                      <input
                        className="lp-input"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder={t("ui.confirmPassword")}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="lp-eye-btn"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      >
                        {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Action button */}
              {userFetched && (
                !otpSent ? (
                  <button type="button" className="lp-btn-primary" style={{ marginBottom: "0.6rem" }} onClick={handleSendOtp} disabled={loading}>
                    {loading ? t("ui.sending") : t("ui.sendOtp")} <FaArrowRight />
                  </button>
                ) : (
                  <button type="submit" className="lp-btn-primary" style={{ marginBottom: "0.6rem" }} disabled={loading}>
                    {loading ? t("ui.verifying") : t("ui.setNewPassword")} <FaArrowRight />
                  </button>
                )
              )}

              <div className="lp-divider">OR</div>

              <button type="button" className="lp-btn-outline" onClick={() => navigate("/login")}>
                <FaSignInAlt /> {t("ui.goToLogin")}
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

export default ForgotPasswordPage;
