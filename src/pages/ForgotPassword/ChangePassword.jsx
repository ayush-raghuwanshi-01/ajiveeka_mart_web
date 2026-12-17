import React, { useState, useContext, useEffect } from "react";

import { Form, Row, Col, Button, Alert, Container, Spinner, InputGroup } from "react-bootstrap";
import axios from "axios";
import SectionHeader from "../../components/Shared/SectionHeader";
import { AuthContext } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "react-toastify";
import { sanitizeText } from "../../utils/security";
import Swal from "sweetalert2";
import {
  STRONG_PASSWORD_REGEX,
  STRONG_PASSWORD_MESSAGE,
  OTP_4_TO_6_REGEX,
  rejectPasswordSameAsIdentifiers,
} from "../../utils/validationConstants";


export default function ChangePassword() {




  const { user } = useContext(AuthContext);

  const username = user?.username;

  console.log("User object:", user);
  // console.log("Mobile:", mobile);

  const userId = user?.userId;
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [resendTimer, setResendTimer] = useState(0);


  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [variant, setVariant] = useState("success");

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  })

  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [captchaInput, setCaptchaInput] = useState("");


  function generateCaptcha() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return Array.from({ length: 5 }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length))
    ).join("");
  }

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  useEffect(() => {
    if (resendTimer === 0) return;

    const interval = setInterval(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [resendTimer]);


  const handleResendOtp = async () => {
    try {
      const response = await api.post(
        "/mpmartv/sendOtpForChangePassword",
        { userId }
      );

      if (response.data.status) {
        toast.success("OTP resent successfully");
        setResendTimer(30); // 30 seconds cooldown
      } else {
        toast.error(response.data.message || "Failed to resend OTP");
      }
    } catch (error) {
      toast.error("Failed to resend OTP");
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();

    //  PHASE 1: Validate password BEFORE sending OTP
    if (!oldPassword.trim()) {
      setMessage("Old Password cannot be blank!");
      setVariant("danger");
      return;
    }

    if (!otpSent) {

      if (newPassword !== confirmPassword) {
        setMessage(" New password and confirm password do not match");
        setVariant("danger");
        return;
      }

      try {
        console.log("User object:", user);

        const response = await api.post(
          "/mpmartv/sendOtpForChangePassword",
          //  { mobile }
          { userId }
        );

        if (response.data.status) {
          toast.success(response.data.message || "OTP sent successfully");
          setOtpSent(true);
          setResendTimer(30);
        } else {
          toast.error(response.data.message || "Failed to send OTP");
        }

      } catch (error) {
        let errorMsg = "Failed to send OTP";

        if (error.response?.data) {
          const data = error.response.data;

          errorMsg =
            data.message ||
            data.errorMessage ||
            errorMsg;
        }

        toast.error(errorMsg);
      }


      return;

    }

    //  PHASE 2: OTP verification + password change

    if (!otp.trim() || !OTP_4_TO_6_REGEX.test(otp.trim())) {
      toast.error("Please enter a valid OTP (4–6 digits)");
      return;
    }

    setLoading(true);

    try {
      // STEP 1: Verify OTP
      const otpResponse = await api.post(
        "/mpmartv/verifyOtpForChangePassword",
        {
          userId,
          username,
          otp
        }
      );

      if (!otpResponse.data.status) {
        toast.error(otpResponse.data.message || "Invalid OTP");
        setLoading(false);
        return;
      }

      // STEP 2: OTP correct → Change password
      const changePassResponse = await api.post("/api/user/changepassword", {
        userId,
        oldPassword,
        newPassword,
      });

      toast.success(
        changePassResponse.data?.message ||
        "Password changed successfully "
      );




      setMessage(" Password changed successfully");
      setVariant("success");

      // Reset all
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setOtp("");
      setOtpSent(false);
      setResendTimer(0);

      setCaptcha(generateCaptcha());
      setCaptchaInput("");

      // setTimeout(() => navigate("/"), 2000);
      const role = (user?.role || "").toUpperCase();

      setTimeout(() => {
        if (
          role.includes("DEPARTMENT") ||
          role.includes("ADMIN") ||
          role.includes("WAREHOUSE") ||
          role.includes("RURALMART") ||
          role.includes("SHG")
        ) {
          navigate("/admin");
        } else {
          navigate("/");
        }
      }, 2000);

    } catch (error) {
      setMessage(
        error.response?.data?.message || " Failed to change password"
      );
      setVariant("danger");
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="form-bg py-4">
      <Container>
        <div className="form-card p-4 shadow-sm bg-white rounded">
          <SectionHeader title="Change Password" />

          {message && <Alert variant={variant}>{message}</Alert>}

          <Form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();

              setErrors({
                oldPassword: false,
                newPassword: false,
                confirmPassword: false,
              });

              if (!oldPassword.trim()) {
                setMessage("Old Password cannot be blank!");
                setVariant("danger");
                setErrors({ oldPassword: true });
                return;
              }
              if (!newPassword) {
                setMessage("New Password cannot be blank!");
                setVariant("danger")
                setErrors({ newPassword: true });
                return;

              }
              if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
                setMessage(STRONG_PASSWORD_MESSAGE);
                setVariant("danger")
                setErrors({ newPassword: true });

                return;
              }

              if (newPassword === oldPassword) {
                setMessage("New Password must be different from Old Password!");
                setVariant("danger");
                setErrors({ newPassword: true });
                return;
              }

              const sameIdErr = rejectPasswordSameAsIdentifiers(newPassword, {
                mobile: user?.mobileNo || user?.username,
              });
              if (sameIdErr) {
                setMessage(sameIdErr);
                setVariant("danger");
                setErrors({ newPassword: true });
                return;
              }

              if (!confirmPassword) {
                setMessage("Confirm Password cannot be blank!");
                setErrors({ confirmPassword: true });
                return
              }
              if (newPassword !== confirmPassword) {
                setMessage("Password and Confirm Password do not match!");
                setVariant("danger");
                setErrors({ newPassword: true });
                setErrors({ confirmPassword: true });
                return;
              }

              if (!captchaInput.trim()) {
                setMessage("Please enter captcha!");
                setVariant("danger");
                return;
              }

              if (captchaInput.trim().toUpperCase() !== captcha) {
                setMessage("Invalid captcha. Try again!");
                setVariant("danger");
                setCaptcha(generateCaptcha());
                setCaptchaInput("");
                return;
              }

              handleSubmit(e);
            }
            }
          >
            <Row className="g-3">
              <Col md={12} >
                <Form.Group >
                  <Form.Label>Old Password <span style={{ color: "red" }}>*</span></Form.Label>

                  <InputGroup>
                    <Form.Control
                      type={showOldPassword ? "text" : "password"}
                      value={oldPassword}
                      isInvalid={errors.oldPassword}
                      onChange={(e) => {
                        setOldPassword(e.target.value);
                        setErrors((p) => ({...p, oldPassword: false}));
                      }}
                      autoComplete="current-password"
                      required
                      maxLength={128}
                    />
                    <Button
                      variant="link"
                      onClick={() => setShowOldPassword((prev) => !prev)}
                      tabIndex={-1}
                      aria-label={showOldPassword ? "Hide old password" : "Show old password"}
                    >
                      {showOldPassword ? <FaEyeSlash /> : <FaEye />}
                    </Button>

                  </InputGroup>
                </Form.Group>
              </Col>


              <Col md={12}>
                <Form.Group>
                  <Form.Label>{sanitizeText("New Password")} <span style={{ color: "red" }}>*</span></Form.Label>

                  <InputGroup>
                    <Form.Control
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      isInvalid={errors.newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setErrors((p) => ({ ...p, newPassword: false }))
                      }}
                      maxLength={128}
                      required
                    />
                    <Button
                      variant="link"
                      className="text-secondary text-decoration-none"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      tabIndex={-1}
                    >
                      {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                    </Button>
                  </InputGroup>
                </Form.Group>
              </Col>

              <Col md={12}>
                <Form.Group>
                  <Form.Label>{sanitizeText("Confirm New Password")} <span style={{ color: "red" }}>*</span></Form.Label>
                  <InputGroup>
                    <Form.Control
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      isInvalid={errors.confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setErrors((p) => ({ ...p, confirmPassword: false }));
                      }}
                      maxLength={128}
                      required
                    />
                    <Button
                      variant="link"
                      className="text-secondary text-decoration-none"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      tabIndex={-1}
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    >
                      {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                    </Button>
                  </InputGroup>
                </Form.Group>
              </Col>

              <Col md={12}>
                <Form.Group>
                  <Form.Label>{sanitizeText("Captcha *")}</Form.Label>

                  <Row className="g-2 align-items-center">
                    <Col xs={6}>
                      <Form.Control
                        type="text"
                        placeholder="Enter captcha"
                        value={captchaInput}
                        onChange={(e) =>
                          setCaptchaInput(e.target.value.toUpperCase())
                        }
                      />
                    </Col>



                    <Col xs={4}>
                      <div
                        style={{
                          background: "#eee",
                          borderRadius: 6,
                          height: 38,
                          fontWeight: 600,
                          letterSpacing: 2,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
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
                          setCaptchaInput("");
                        }}
                      >
                        ↻
                      </Button>
                    </Col>
                  </Row>

                  {otpSent && (
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>{sanitizeText("Enter OTP *")}</Form.Label>

                        <Row className="g-2">
                          <Col xs={8}>
                            <Form.Control
                              type="text"
                              placeholder="Enter OTP"
                              value={otp}
                              onChange={(e) => setOtp(e.target.value)}
                            />
                          </Col>

                          <Col xs={4}>
                            <Button
                              variant="outline-primary"
                              onClick={handleResendOtp}
                              disabled={resendTimer > 0}
                              style={{ width: "100%" }}
                            >
                              {resendTimer > 0
                                ? `Resend in ${resendTimer}s`
                                : "Resend OTP"}
                            </Button>
                          </Col>
                        </Row>
                      </Form.Group>
                    </Col>
                  )}

                </Form.Group>
              </Col>


              <Col xs={12} className="mt-3">
                <Button
                  type="submit"
                  className="d-flex align-items-center gap-2"
                  disabled={loading}
                >
                  {otpSent ? "Verify OTP & Update Password" : "Send OTP"}
                  {loading && <Spinner animation="border" size="sm" />}
                </Button>

              </Col>
            </Row>
          </Form>
        </div>
      </Container>
    </div>
  );
}

// import React, { useState } from "react";
// import axios from "axios";

// const ChangePassword = ({ userId }) => {
//   const [oldPassword, setOldPassword] = useState("");
//   const [newPassword, setNewPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");
//   const [message, setMessage] = useState("");

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     if (newPassword !== confirmPassword) {
//       setMessage("❌ New password and confirm password do not match");
//       return;
//     }

//     try {
//       const response = await axios.post(
//         "/api/user/change-password",
//         {
//           userId: userId,
//           oldPassword: oldPassword,
//           newPassword: newPassword
//         }
//       );

//       setMessage("✅ Password changed successfully");
//       setOldPassword("");
//       setNewPassword("");
//       setConfirmPassword("");

//     } catch (error) {
//       setMessage(
//         error.response?.data?.message || "❌ Failed to change password"
//       );
//     }
//   };

//   return (
//     <div className="change-password-container">
//       <h2>Change Password</h2>

//       <form onSubmit={handleSubmit}>
//         <div>
//           <label>Old Password</label>
//           <input
//             type="password"
//             value={oldPassword}
//             onChange={(e) => setOldPassword(e.target.value)}
//             required
//           />
//         </div>

//         <div>
//           <label>New Password</label>
//           <input
//             type="password"
//             value={newPassword}
//             onChange={(e) => setNewPassword(e.target.value)}
//             required
//           />
//         </div>

//         <div>
//           <label>Confirm New Password</label>
//           <input
//             type="password"
//             value={confirmPassword}
//             onChange={(e) => setConfirmPassword(e.target.value)}
//             required
//           />
//         </div>

//         <button type="submit">Update Password</button>
//       </form>

//       {message && <p>{message}</p>}
//     </div>
//   );
// };

// export default ChangePassword;
