import React, { useState, useEffect } from "react";
import { Form, Row, Col, Button, Spinner } from "react-bootstrap";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useLocation } from "react-router-dom";

const RegistrationAccess = ({
  onVerified,
  onShgFetched,
  setVerifiedMobileNo,
}) => {
  const isValidationNeeded = true;
  const location = useLocation();

  const [formData, setFormData] = useState({
    code: "",
    mobile: "",
    otp: "",
    captcha: "",
  });

  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [shgData, setShgData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [otpVerifyTimer, setOtpVerifyTimer] = useState(0);

  // Minimum wait before seller OTP verification
  useEffect(() => {
    if (otpVerifyTimer <= 0) return;

    const timerId = setTimeout(() => {
      setOtpVerifyTimer((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearTimeout(timerId);
  }, [otpVerifyTimer]);

  function generateCaptcha() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return Array.from({ length: 5 }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length)),
    ).join("");
  }

  useEffect(() => {
    if (location.state?.reset) {
      setFormData({ code: "", mobile: "", otp: "", captcha: "" });
      setShgData(null);
      setOtpSent(false);
      setOtpVerified(false);
      setResendTimer(0);
      setOtpVerifyTimer(0);
      setCaptcha(generateCaptcha());
    }
  }, [location.state]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timerId = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timerId);
    }
  }, [resendTimer]);

  const handleSendOtp = async () => {
    const { code, mobile } = formData;

    if (!code || !mobile) {
      toast.warning("Please enter both SHG Code and Mobile number");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      toast.warning(
        "Please enter valid 10 digit mobile number starting with 6, 7, 8 or 9",
      );
      return;
    }

    if (!formData.captcha.trim() && isValidationNeeded) {
      toast.error("Please enter captcha.");
      return;
    }

    if (
      formData.captcha.trim().toUpperCase() !== captcha &&
      isValidationNeeded
    ) {
      toast.error("Invalid captcha. Please try again.");
      setCaptcha(generateCaptcha());
      setFormData({ ...formData, captcha: "" });
      return;
    }

    const payload = {
      departmentId: 2,
      shgCode: code.trim(),
      newMobileNumber: mobile.trim(),
    };

    try {
      setLoading(true);
      const params = new URLSearchParams(payload).toString();

      // UPDATED: new API call
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/mpmartv/fetchShgFromNrlm?${params}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const data = await response.json();

      if (data?.srlm) {
        setShgData(data);
        onShgFetched && onShgFetched(data);

        toast.success("SHG data found and OTP sent successfully!");

        setOtpSent(true);
        setOtpVerified(false);
        setResendTimer(120);
        setOtpVerifyTimer(30);

        setFormData((prev) => ({
          ...prev,
          otp: "",
        }));
      } else {
        toast.error(data?.errorMessage || "No SHG data found");
        setShgData(null);
        setOtpSent(false);
        setOtpVerified(false);
      }
    } catch (error) {
      console.error("Error fetching SHG data:", error);
      toast.error(
        "Failed to fetch SHG data. Please check the server or try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const { code, mobile, otp } = formData;

    if (otpVerifyTimer > 0) {
      toast.warning(
        `Please wait ${otpVerifyTimer} seconds before verifying OTP.`,
      );
      return;
    }
    if (otp.length !== 6) {
      toast.warning("Please enter a valid 6-digit OTP");
      return;
    }

    const payload = {
      otp: otp.trim(),
      shgCode: code.trim(),
      mobileNo: mobile.trim(),
    };

    try {
      setLoading(true);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/mpmartv/authenticateotpforshg`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const data = await response.json();

      if (data?.id === 1 || data === true) {
        // OTP verified mobile save in parent
        setVerifiedMobileNo(mobile.trim());
        toast.success("OTP verified successfully!");
        setOtpVerified(true);
        onVerified();
      } else {
        toast.error(data?.message || "Invalid OTP! Please try again.");
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      toast.error("Failed to verify OTP. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFormData({ code: "", mobile: "", otp: "", captcha: "" });
    setShgData(null);
    setOtpSent(false);
    setOtpVerified(false);
    setResendTimer(0);
    setOtpVerifyTimer(0);
    setCaptcha(generateCaptcha());
  };

  return (
    <div className="border rounded p-4 bg-white shadow-sm">
      <h5 className="text-primary fw-bold mb-3">Verify</h5>

      <Form>
        <Row className="g-3">
          <Col md={6}>
            <Form.Group>
              <Form.Label>
                Self Help Group Code <span style={{ color: "red" }}>*</span>
              </Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter Group Code"
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value })
                }
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>
                Mobile Number <span style={{ color: "red" }}>*</span>
              </Form.Label>
              <Form.Control
                type="text"
                maxLength={10}
                placeholder="Enter Mobile Number"
                value={formData.mobile}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    mobile: e.target.value.replace(/\D/g, ""),
                  })
                }
              />
            </Form.Group>
          </Col>
        </Row>

        <Form.Group className="mb-4 mt-3">
          <Form.Label>Captcha</Form.Label>
          <Row className="g-2 align-items-center">
            <Col xs={5}>
              <Form.Control
                type="text"
                placeholder="Enter captcha"
                value={formData.captcha}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    captcha: e.target.value.toUpperCase(),
                  })
                }
              />
            </Col>
            <Col xs={3}>
              <div
                className="captcha-box d-flex align-items-center justify-content-center"
                style={{
                  background: "#eee",
                  borderRadius: 6,
                  height: 38,
                  fontWeight: 600,
                  letterSpacing: 2,
                  userSelect: "none",
                }}
              >
                {captcha}
              </div>
            </Col>
            <Col xs={2} className="p-0">
              <Button
                variant="outline-secondary"
                onClick={() => {
                  setCaptcha(generateCaptcha());
                  setFormData({ ...formData, captcha: "" });
                }}
              >
                ↻
              </Button>
            </Col>
          </Row>
        </Form.Group>

        {loading && (
          <div className="text-center mt-3">
            <Spinner animation="border" size="sm" /> Processing...
          </div>
        )}

        {shgData && otpSent && (
          <Row className="g-3 mt-2">
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  OTP <span style={{ color: "red" }}>*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  maxLength={6}
                  placeholder="Enter OTP"
                  value={formData.otp}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      otp: e.target.value.replace(/\D/g, ""),
                    })
                  }
                />
              </Form.Group>
            </Col>
            <Col
              md={6}
              className="d-flex align-items-end justify-content-start"
            >
              <Button
                variant="success"
                onClick={handleVerifyOtp}
                disabled={loading || otpVerifyTimer > 0}
              >
                {loading
                  ? "Verifying..."
                  : otpVerifyTimer > 0
                    ? `Wait ${otpVerifyTimer}s`
                    : "Verify OTP"}
              </Button>
            </Col>
          </Row>
        )}

        <Row className="mt-3">
          <Col className="d-flex justify-content-end gap-2">
            <Button
              variant="secondary"
              onClick={handleClear}
              disabled={loading}
            >
              Clear
            </Button>

            <Button
              variant="primary"
              onClick={handleSendOtp}
              disabled={loading || resendTimer > 0}
            >
              {loading
                ? "Processing..."
                : resendTimer > 0
                  ? `Resend OTP in ${resendTimer}s`
                  : "Send OTP"}
            </Button>
          </Col>
        </Row>
      </Form>
    </div>
  );
};

export default RegistrationAccess;
