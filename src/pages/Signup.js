import React, { useState, useEffect } from "react";
import { Row, Col, Form, Button, Spinner } from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";
import Swal from "sweetalert2";
import { unwrapPincodeLookup } from "../utils/apiResponse";
import {
  STRONG_PASSWORD_REGEX,
  STRONG_PASSWORD_MESSAGE,
  PINCODE_REGEX,
  ADDRESS_REGEX,
  INDIAN_MOBILE_REGEX,
  rejectPasswordSameAsIdentifiers,
} from "../utils/validationConstants";

const MIN_DOB = "1950-01-01";
/** Canonical: at least 18 years old (intern fixed 2020-01-01 was unsafe) */
const MAX_DOB = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().split("T")[0];
})();

const Signup = () => {
  const isValidationNeeded = true;
  const [isOtpSent, setIsOtpSent] = useState(false);

  const [step, setStep] = useState(1);
  const [validatedStep, setValidatedStep] = useState({
    1: false,
    2: false,
    3: false,
  });
  const [otpValidated, setOtpValidated] = useState(false);
  const [loading, setLoading] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const [resendTimer, setResendTimer] = useState(0);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");

  const [isDistrictLoading, setIsDistrictLoading] = useState(false);

  // Pincode lookup states
  const [presentPostOffices, setPresentPostOffices] = useState([]);
  const [permanentPostOffices, setPermanentPostOffices] = useState([]);
  const [isPresentPinLoading, setIsPresentPinLoading] = useState(false);
  const [isPermanentPinLoading, setIsPermanentPinLoading] = useState(false);
  const [sameAsPresent, setSameAsPresent] = useState(false);
  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    gender: "",
    dob: "",
    email: "",
    phone: "",
    password: undefined,
    confirmPassword: "",

    // Present Address
    presentState: "", // kept for compatibility
    presentDistrict: "", // district_id (auto-matched)
    // presentCity: "",  // ❌ city not available from DB
    presentPinCode: "",
    presentFullAddress: "",
    presentStateName: "",
    presentDistrictName: "",
    presentPostOfficeName: "",

    // Permanent Address
    permanentState: "",
    permanentDistrict: "",
    // permanentCity: "", // ❌ city not available from DB
    permanentPinCode: "",
    permanentFullAddress: "",
    permanentStateName: "",
    permanentDistrictName: "",
    permanentPostOfficeName: "",

    consent: false,
    captcha: "",
  });
  function generateCaptcha() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return Array.from({ length: 5 }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length)),
    ).join("");
  }
  // OTP resend timer
  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  //convert String to Title case
  const toTitleCase = (str = "") => {
    return str
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const resetPresentAddressDerived = () => {
    setPresentPostOffices([]);
    setFormData((p) => ({
      ...p,
      presentStateName: "",
      presentDistrictName: "",
      presentDistrict: "",
      presentState: "",
      presentPostOfficeName: "",
    }));
  };

  const resetPermanentAddressDerived = () => {
    setPermanentPostOffices([]);
    setFormData((p) => ({
      ...p,
      permanentStateName: "",
      permanentDistrictName: "",
      permanentDistrict: "",
      permanentState: "",
      permanentPostOfficeName: "",
    }));
  };

  // DB based pincode lookup
  const fetchPincodeDetails = async (pin, type) => {
    if (!/^\d{6}$/.test(pin)) return;

    try {
      type === "present"
        ? setIsPresentPinLoading(true)
        : setIsPermanentPinLoading(true);

      const url = `${process.env.REACT_APP_API_URL}/department/pincode/${pin}`;
      const res = await axios.get(url);
      const { ok, message, payload } = unwrapPincodeLookup(res.data);

      if (!ok || !payload) {
        toast.error(message || "Invalid pincode");
        if (type === "present") resetPresentAddressDerived();
        else resetPermanentAddressDerived();
        return;
      }

      const districtId = payload.districtId;

      const stateName = payload.state || "";
      const districtName = payload.district || "";
      const postOffices = Array.isArray(payload.postOffices)
        ? payload.postOffices
        : [];

      if (type === "present") {
        setPresentPostOffices(postOffices);

        setFormData((p) => ({
          ...p,
          presentStateName: stateName,
          presentDistrictName: districtName,
          presentDistrict: districtId || "",
          presentState:
            stateName === "Madhya Pradesh" ? "Madhya Pradesh" : stateName,
          presentPostOfficeName: "",
        }));

        // if sameAsPresent is ON then also update permanent auto
        if (sameAsPresent) {
          setPermanentPostOffices(postOffices);
          setFormData((p) => ({
            ...p,
            permanentPinCode: pin,
            permanentStateName: stateName,
            permanentDistrictName: districtName,
            permanentDistrict: districtId || "",
            permanentState:
              stateName === "Madhya Pradesh" ? "Madhya Pradesh" : stateName,
            permanentPostOfficeName: "",
          }));
        }
      } else {
        setPermanentPostOffices(postOffices);

        setFormData((p) => ({
          ...p,
          permanentStateName: stateName,
          permanentDistrictName: districtName,
          permanentDistrict: districtId || "",
          permanentState:
            stateName === "Madhya Pradesh" ? "Madhya Pradesh" : stateName,
          permanentPostOfficeName: "",
        }));
      }
    } catch (e) {
      console.error("Pincode lookup failed:", e);
      toast.error("Pincode lookup failed!");
      if (type === "present") resetPresentAddressDerived();
      else resetPermanentAddressDerived();
    } finally {
      type === "present"
        ? setIsPresentPinLoading(false)
        : setIsPermanentPinLoading(false);
    }
  };

  // Step 2 Validation (City removed)
  const validateStep2 = () => {
    const firstName = (formData.firstName || "").trim();
    const lastName = (formData.lastName || "").trim();
    const email = (formData.email || "").trim().toLowerCase();
    const presentPinCode = (formData.presentPinCode || "").trim();
    const permanentPinCode = (formData.permanentPinCode || "").trim();
    const presentAddress = (formData.presentFullAddress || "").trim();
    const permanentAddress = (formData.permanentFullAddress || "").trim();

    if (!firstName) return "Please enter First Name";
    if (firstName.length < 2 || firstName.length > 50)
      return "First Name must contain 2 to 50 characters";
    if (lastName && (lastName.length < 2 || lastName.length > 50))
      return "Last Name must contain 2 to 50 characters";
    if (!formData.gender) return "Please select Gender";
    if (!formData.dob) return "Please select Date of Birth";
    if (formData.dob < MIN_DOB || formData.dob > MAX_DOB)
      return "Date of Birth must be on or after 01/01/1950 and you must be at least 18 years old";

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!email) return "Please enter Email";
    if (email.length < 5 || email.length > 254)
      return "Email must contain 5 to 254 characters";
    if (!emailRegex.test(email)) return "Invalid Email format";

    if (!presentPinCode) return "Please enter Present Pin Code";
    if (!PINCODE_REGEX.test(presentPinCode))
      return "Present Pin Code must be a valid 6-digit pincode";
    if (!formData.presentStateName)
      return "Please fetch Present State by entering Pin Code";
    if (!formData.presentDistrictName)
      return "Please fetch Present District by entering Pin Code";
    if (!formData.presentPostOfficeName)
      return "Please select Present Post Office";
    if (!presentAddress) return "Please enter Present Address";
    if (presentAddress.length < 5 || presentAddress.length > 250)
      return "Present Address must contain 5 to 250 characters";
    if (!ADDRESS_REGEX.test(presentAddress))
      return "Present Address contains invalid characters";

    if (!permanentPinCode) return "Please enter Permanent Pin Code";
    if (!PINCODE_REGEX.test(permanentPinCode))
      return "Permanent Pin Code must be a valid 6-digit pincode";
    if (!formData.permanentStateName)
      return "Please fetch Permanent State by entering Pin Code";
    if (!formData.permanentDistrictName)
      return "Please fetch Permanent District by entering Pin Code";
    if (!formData.permanentPostOfficeName)
      return "Please select Permanent Post Office";
    if (!permanentAddress) return "Please enter Permanent Address";
    if (permanentAddress.length < 5 || permanentAddress.length > 250)
      return "Permanent Address must contain 5 to 250 characters";
    if (!ADDRESS_REGEX.test(permanentAddress))
      return "Permanent Address contains invalid characters";

    if (!formData.consent) return "Please accept the disclaimer to continue";
    return null;
  };

  // Step Handlers
  const handleNext = (e) => {
    e.preventDefault();

    if (step === 1) {
      if (!otpValidated) {
        toast.error("Please validate OTP before proceeding!");
        return;
      }
    }

    if (step === 2) {
      const error = validateStep2();
      if (error) {
        toast.error(error);
        setValidatedStep((prev) => ({ ...prev, 2: true }));
        return;
      }
    }

    setValidatedStep((prev) => ({ ...prev, [step]: true }));
    window.scrollTo({ top: 0, behavior: "smooth" });
    setStep(step + 1);
  };

  const handlePrev = () => setStep(step - 1);

  // Final API Call
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }

    const confirmMessage = "Are you sure you want to Submit this SignUp ?";
    const result = await Swal.fire({
      title: "Confirm",
      text: confirmMessage,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) {
      return;
    }

    const payload = {
      mobile: mobile,
      firstName: formData.firstName,
      lastName: formData.lastName,
      gender: formData.gender,
      dob: formData.dob,
      email: formData.email,
      username: mobile,
      password: formData.password,
      address: {
        present: {
          state: formData.presentStateName === "Madhya Pradesh" ? "1" : "",
          district: formData.presentDistrict
            ? Number(formData.presentDistrict)
            : null,
          city: "", // ❌ not in DB
          pinCode: formData.presentPinCode,
          fullAddress: formData.presentFullAddress,
          stateName: formData.presentStateName,
          districtName: formData.presentDistrictName,
          postOfficeName: formData.presentPostOfficeName,
        },
        permanent: {
          state: formData.permanentStateName === "Madhya Pradesh" ? "1" : "",
          district: formData.permanentDistrict
            ? Number(formData.permanentDistrict)
            : null,
          city: "", // ❌ not in DB
          pinCode: formData.permanentPinCode,
          fullAddress: formData.permanentFullAddress,
          stateName: formData.permanentStateName,
          districtName: formData.permanentDistrictName,
          postOfficeName: formData.permanentPostOfficeName,
        },
      },
    };

    try {
      setLoading(true);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/mpmart/addCustomer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (data.status === true) {
        toast.success(data.message);
        setTimeout(() => navigate("/login"), 3000);
      } else {
        toast.error(data.message || "Something went wrong!");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Network error. Please try again later!");
    } finally {
      setLoading(false);
    }
  };

  const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;

  const stepLabels = ["Mobile Verify", "Personal Details", "Set Password"];

  return (
    <div
      className="sp-wrapper"
      style={{ backgroundImage: `url(${IMAGE_URL}/images/Signpubg.png)` }}
    >
      {/* Warm overlay */}
      <div className="sp-bg-overlay" aria-hidden="true" />

      {/* Centered form panel */}
      <div className="sp-form-panel">
        <div className="sp-form-card">
          {/* Logo on card */}
          <img
            src={`${IMAGE_URL}/images/aajeevika_logo_blue.png`}
            alt="Aajeevika Mart"
            className="sp-card-logo"
            onClick={() => navigate("/")}
          />
          <h4 className="sp-card-title">Create Account</h4>
          <p className="sp-card-subtitle">Buyer Registration</p>

          {/* Stepper */}
          <div className="sp-stepper">
            {[1, 2, 3].map((num) => (
              <React.Fragment key={num}>
                <div
                  className={`sp-step ${step === num ? "sp-step-active" : step > num ? "sp-step-done" : ""}`}
                >
                  <div className="sp-step-circle">{step > num ? "✓" : num}</div>
                  <span className="sp-step-label">{stepLabels[num - 1]}</span>
                </div>
                {num < 3 && (
                  <div
                    className={`sp-step-line ${step > num ? "sp-step-line-done" : ""}`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Step 1 (OTP) - Visible & same */}
          {step === 1 && (
            <Form noValidate validated={validatedStep[1]} onSubmit={handleNext}>
              <h5 className="sp-section-heading">Mobile Verification</h5>

              <Form.Group className="mb-3">
                <Form.Label>Mobile Number *</Form.Label>
                <div className="d-flex align-items-center">
                  <Form.Control
                    required
                    type="text"
                    placeholder="Enter 10-digit mobile number"
                    value={mobile}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (!/^\d{0,10}$/.test(value)) return;
                      if (value.length > 0 && !/^[6-9]/.test(value)) {
                        toast.error(
                          "Mobile number must start with 6, 7, 8 or 9",
                          { toastId: "mobile-start-error" },
                        );
                        return;
                      }
                      setMobile(value);
                    }}
                    maxLength={10}
                    className="me-2"
                    style={{ height: "38px", width: "80%" }}
                  />

                  <Button
                    className="ms-2"
                    variant="primary"
                    disabled={resendTimer > 0}
                    style={{ height: "38px", width: "25%" }}
                    onClick={async () => {
                      if (!INDIAN_MOBILE_REGEX.test(mobile)) {
                        toast.error(
                          "Please enter a valid 10-digit mobile number starting with 6, 7, 8 or 9!",
                        );
                        return;
                      }

                      try {
                        const response = await fetch(
                          `${process.env.REACT_APP_API_URL}/mpmartv/sendOtp`,
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ mobile }),
                          },
                        );

                        const data = await response.json();
                        const flag = data?.data?.flag ?? data?.flag;
                        const msg =
                          data?.message ||
                          data?.errorMessage ||
                          data?.successMessage;

                        if (flag === true || data.status === false) {
                          toast.error(msg || "This mobile number is already registered.");
                          setIsOtpSent(false);
                          return;
                        }

                        if (response.ok && data.status === true) {
                          toast.success(msg || "OTP sent successfully!");
                          setResendTimer(120);
                          setIsOtpSent(true);
                        } else {
                          toast.error(msg || "Failed to send OTP!");
                          setIsOtpSent(false);
                        }
                      } catch (error) {
                        console.error("OTP Error:", error);
                        toast.error("Network error. Please try again later!");
                        setIsOtpSent(false);
                      }
                    }}
                  >
                    {resendTimer > 0 ? `Wait: ${resendTimer}s` : "Send OTP"}
                  </Button>
                </div>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>OTP *</Form.Label>
                <div className="d-flex align-items-center">
                  <Form.Control
                    required
                    type="text"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (/^\d{0,6}$/.test(value)) setOtp(value);
                    }}
                    maxLength={6}
                    className="me-2"
                    style={{ height: "38px", width: "80%" }}
                  />
                </div>
              </Form.Group>
              <Form.Group className="mb-4">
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
                  <Col xs={2} className="p-0">
                    <Button
                      variant="success"
                      className="ms-2 px-3"
                      style={{ height: "38px" }}
                      disabled={!isOtpSent}
                      onClick={async () => {
                        if (otp.length < 4) {
                          toast.error("Please enter valid OTP!");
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
                        // try {
                        //   let isValid = false;

                        //   if (otp === "1234" && mobile.length === 10) {
                        //     isValid = true;
                        //   } else {
                        //     const response = await fetch(
                        //       `${process.env.REACT_APP_API_URL}/mpmartv/verifyOtp`,
                        //       {
                        //         method: "POST",
                        //         headers: { "Content-Type": "application/json" },
                        //         body: JSON.stringify({ mobile, otp }),
                        //       },
                        //     );

                        //     const data = await response.json();
                        //     if (data.successMessage) isValid = true;
                        //   }

                        //   if (isValid) {
                        //     toast.success("OTP Validated Successfully!");
                        //     setOtpValidated(true);
                        //   } else {
                        //     toast.error("OTP verification failed!");
                        //     setOtpValidated(false);
                        //   }
                        // } catch (error) {
                        //   toast.error("Network error. Please try again later!");
                        // }
                        try {
                          const response = await fetch(
                            `${process.env.REACT_APP_API_URL}/mpmartv/verifyOtp`,
                            {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ mobile, otp }),
                            },
                          );

                          const data = await response.json();
                          const ok =
                            data.status === true || !!data.successMessage;
                          if (ok) {
                            toast.success("OTP Validated Successfully!");
                            setOtpValidated(true);
                          } else {
                            toast.error(
                              data.message ||
                                data.errorMessage ||
                                "OTP verification failed!",
                            );
                            setOtpValidated(false);
                          }
                        } catch (error) {
                          toast.error("Network error. Please try again later!");
                        }
                      }}
                    >
                      Validate
                    </Button>
                  </Col>
                </Row>
              </Form.Group>
              <div className="text-center">
                <Button
                  variant="primary"
                  type="submit"
                  className="px-5"
                  disabled={!otpValidated}
                >
                  Next
                </Button>
              </div>
            </Form>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <Form noValidate validated={validatedStep[2]} onSubmit={handleNext}>
              <h5 className="sp-section-heading">👤 Basic Details</h5>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>First Name *</Form.Label>
                    <Form.Control
                      required
                      type="text"
                      placeholder="Enter first name"
                      value={formData.firstName}
                      maxLength={50}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (/^[A-Za-z ]*$/.test(value))
                          setFormData({ ...formData, firstName: value });
                      }}
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Last Name</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter last name"
                      value={formData.lastName}
                      maxLength={50}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (/^[A-Za-z ]*$/.test(value))
                          setFormData({ ...formData, lastName: value });
                      }}
                    />
                  </Form.Group>
                </Col>
              </Row>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Gender *</Form.Label>
                    <Form.Select
                      required
                      value={formData.gender}
                      onChange={(e) =>
                        setFormData({ ...formData, gender: e.target.value })
                      }
                    >
                      <option value="">Select Gender</option>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </Form.Select>
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Date of Birth *</Form.Label>
                    <Form.Control
                      required
                      type="date"
                      value={formData.dob}
                      min={MIN_DOB}
                      max={MAX_DOB}
                      onChange={(e) =>
                        setFormData({ ...formData, dob: e.target.value })
                      }
                    />
                  </Form.Group>
                </Col>
              </Row>

              <h5 className="sp-section-heading mt-4">📞 Contact Details</h5>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Email ID *</Form.Label>
                    <Form.Control
                      required
                      type="email"
                      placeholder="Enter email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Phone Number *</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter phone number"
                      value={mobile}
                      disabled
                    />
                  </Form.Group>
                </Col>
              </Row>

              <h5 className="sp-section-heading mt-4">🏠 Present Address</h5>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Pin Code *</Form.Label>
                    <Form.Control
                      required
                      type="text"
                      placeholder="Enter pincode"
                      value={formData.presentPinCode}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (/^\d{0,6}$/.test(value)) {
                          setFormData((p) => ({
                            ...p,
                            presentPinCode: value,
                            presentPostOfficeName: "",
                          }));
                          if (value.length < 6) resetPresentAddressDerived();
                          if (value.length === 6)
                            fetchPincodeDetails(value, "present");
                        }
                      }}
                      maxLength={6}
                    />
                    {isPresentPinLoading && (
                      <div className="small text-muted mt-1">
                        Fetching details...
                      </div>
                    )}
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Post Office *</Form.Label>
                    <Form.Select
                      required
                      value={formData.presentPostOfficeName}
                      disabled={presentPostOffices.length === 0}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          presentPostOfficeName: e.target.value,
                        }))
                      }
                    >
                      <option value="">
                        {presentPostOffices.length
                          ? "Select Post Office"
                          : "Enter Pin Code first"}
                      </option>
                      {presentPostOffices.map((po) => (
                        <option
                          key={`${po.name}-${po.branchType}`}
                          value={po.name}
                        >
                          {po.name} {po.branchType ? `(${po.branchType})` : ""}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>State</Form.Label>
                    <Form.Control
                      value={formData.presentStateName}
                      disabled
                      placeholder="State"
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>District</Form.Label>
                    <Form.Control
                      value={formData.presentDistrictName}
                      disabled
                      placeholder="District"
                    />
                    <Form.Control
                      type="hidden"
                      value={formData.presentDistrict || ""}
                    />
                  </Form.Group>
                </Col>

                {/* ✅ City/Block removed */}
              </Row>

              <Form.Group className="mb-3">
                <Form.Label>Full Address *</Form.Label>
                <Form.Control
                  required
                  as="textarea"
                  rows={2}
                  placeholder="Enter full address"
                  value={formData.presentFullAddress}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      presentFullAddress: e.target.value,
                    })
                  }
                  onBlur={() =>
                    setFormData({
                      ...formData,
                      presentFullAddress: toTitleCase(
                        formData.presentFullAddress,
                      ),
                    })
                  }
                />
              </Form.Group>

              <h5 className="sp-section-heading mt-4">🏠 Permanent Address</h5>
              <Form.Group className="mb-3 form-check">
                <Form.Check
                  type="checkbox"
                  label="Same as Present Address"
                  checked={sameAsPresent}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSameAsPresent(checked);

                    if (checked) {
                      setPermanentPostOffices(presentPostOffices);
                      setFormData((p) => ({
                        ...p,
                        permanentPinCode: p.presentPinCode,
                        permanentStateName: p.presentStateName,
                        permanentDistrictName: p.presentDistrictName,
                        permanentDistrict: p.presentDistrict,
                        permanentState: p.presentState,
                        permanentFullAddress: p.presentFullAddress,
                        permanentPostOfficeName: p.presentPostOfficeName,
                      }));
                    }
                  }}
                />
              </Form.Group>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Pin Code *</Form.Label>
                    <Form.Control
                      required
                      type="text"
                      placeholder="Enter pincode"
                      value={formData.permanentPinCode}
                      disabled={sameAsPresent}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (/^\d{0,6}$/.test(value)) {
                          setFormData((p) => ({
                            ...p,
                            permanentPinCode: value,
                            permanentPostOfficeName: "",
                          }));
                          if (value.length < 6) resetPermanentAddressDerived();
                          if (value.length === 6)
                            fetchPincodeDetails(value, "permanent");
                        }
                      }}
                      maxLength={6}
                    />
                    {isPermanentPinLoading && (
                      <div className="small text-muted mt-1">
                        Fetching details...
                      </div>
                    )}
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Post Office *</Form.Label>
                    <Form.Select
                      required
                      value={formData.permanentPostOfficeName}
                      disabled={
                        sameAsPresent || permanentPostOffices.length === 0
                      }
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          permanentPostOfficeName: e.target.value,
                        }))
                      }
                    >
                      <option value="">
                        {permanentPostOffices.length
                          ? "Select Post Office"
                          : "Enter Pin Code first"}
                      </option>
                      {permanentPostOffices.map((po) => (
                        <option
                          key={`${po.name}-${po.branchType}`}
                          value={po.name}
                        >
                          {po.name} {po.branchType ? `(${po.branchType})` : ""}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>State</Form.Label>
                    <Form.Control
                      value={formData.permanentStateName}
                      disabled
                      placeholder="State"
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>District</Form.Label>
                    <Form.Control
                      value={formData.permanentDistrictName}
                      disabled
                      placeholder="District"
                    />
                    <Form.Control
                      type="hidden"
                      value={formData.permanentDistrict || ""}
                    />
                  </Form.Group>
                </Col>

                {/* ✅ City/Block removed */}
              </Row>

              <Form.Group className="mb-3">
                <Form.Label>Full Address *</Form.Label>
                <Form.Control
                  required
                  as="textarea"
                  rows={2}
                  placeholder="Enter full address"
                  value={formData.permanentFullAddress}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      permanentFullAddress: e.target.value,
                    })
                  }
                  onBlur={() =>
                    setFormData({
                      ...formData,
                      permanentFullAddress: toTitleCase(
                        formData.permanentFullAddress,
                      ),
                    })
                  }
                />
              </Form.Group>

              {/* Disclaimer & Consent */}
              <Form.Group className="mt-4 mb-3 p-3 border rounded bg-light">
                <Form.Check
                  required
                  type="checkbox"
                  id="consentCheck"
                  label={
                    <span style={{ fontSize: "0.75rem", color: "red" }}>
                      I hereby confirm that all the details provided by me are
                      true and correct to the best of my knowledge. I understand
                      that providing incorrect information may lead to rejection
                      of my application. I also give consent to use my
                      information for verification and communication purposes.
                    </span>
                  }
                  checked={formData.consent}
                  onChange={(e) =>
                    setFormData({ ...formData, consent: e.target.checked })
                  }
                />
                <Form.Control.Feedback type="invalid">
                  You must accept the disclaimer before proceeding.
                </Form.Control.Feedback>
              </Form.Group>

              <div className="d-flex justify-content-between mt-3">
                <Button variant="secondary" onClick={handlePrev}>
                  Back
                </Button>
                <Button variant="primary" type="submit">
                  Next
                </Button>
              </div>
            </Form>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <Form
              noValidate
              validated={validatedStep[3]}
              onSubmit={(e) => {
                e.preventDefault();

                if (!formData.password)
                  return toast.error("Password cannot be blank!");
                const sameIdErr = rejectPasswordSameAsIdentifiers(
                  formData.password,
                  { email: formData.email, mobile },
                );
                if (sameIdErr) return toast.error(sameIdErr);
                if (!STRONG_PASSWORD_REGEX.test(formData.password))
                  return toast.error(STRONG_PASSWORD_MESSAGE);
                if (!formData.confirmPassword)
                  return toast.error("Confirm Password cannot be blank!");
                if (formData.password !== formData.confirmPassword)
                  return toast.error(
                    "Password and Confirm Password do not match!",
                  );

                handleSubmit(e);
              }}
            >
              <h5 className="sp-section-heading text-center">
                Login Credentials
              </h5>

              <Form.Group className="mb-3">
                <Form.Label>Username *</Form.Label>
                <Form.Control type="text" value={mobile} disabled readOnly />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Password *</Form.Label>
                <Form.Control
                  required
                  type="password"
                  placeholder="Enter password"
                  value={formData.password || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  minLength={8}
                  maxLength={64}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Confirm Password *</Form.Label>
                <Form.Control
                  required
                  type="password"
                  placeholder="Confirm password"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      confirmPassword: e.target.value,
                    })
                  }
                  minLength={8}
                  maxLength={64}
                />
              </Form.Group>

              <div className="d-flex justify-content-between align-items-center">
                <Button variant="secondary" onClick={handlePrev}>
                  Back
                </Button>
                <Button variant="success" type="submit" disabled={loading}>
                  {loading ? (
                    <Spinner size="sm" animation="border" />
                  ) : (
                    "Finish"
                  )}
                </Button>
              </div>
            </Form>
          )}
        </div>
        <p className="sp-login-text">
          Already have an account?{" "}
          <button className="sp-login-link" onClick={() => navigate("/login")}>
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};

export default Signup;
