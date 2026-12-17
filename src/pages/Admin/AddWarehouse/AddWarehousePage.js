import React, { useEffect, useState, useContext, useRef } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Spinner,
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../context/AuthContext";
import api from "../../../services/api";
import Swal from "sweetalert2";
import { unwrapPincodeLookup } from "../../../utils/apiResponse";
/* ---------- REGEX HELPERS ---------- */
const ENGLISH_REGEX = /^[A-Za-z0-9\s.,()-]*$/;
const NO_NUM_REGEX = /^[A-Za-z\s.,()-]*$/;
const HINDI_REGEX = /^[\u0900-\u097F\s.,()-]*$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

const pink = { borderColor: "#d63384" };

export default function AddWarehousePage() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext); // logged-in user

  const [officeList, setOfficeList] = useState([]);
  const [loadingOffices, setLoadingOffices] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fetchingPin, setFetchingPin] = useState(false);
  const [pincodeVerified, setPincodeVerified] = useState(false);
  const [district, setDistrict] = useState("");
  const latestPincodeRef = useRef("");

  const [model, setModel] = useState({
    officeId: "",
    warehouseNameEnglish: "",
    warehouseNameHindi: "",
    address: "",
    pincode: "",
    city: "",
    contactPerson: "",
    contactMobile: "",
    createdBy: user?.username || "",
  });

  const [errs, setErrs] = useState({});

  // ---------------- LOAD OFFICES ----------------
  // useEffect(() => {
  //   (async () => {
  //     try {
  //       const res = await api.get("/warehouse/getOffices");
  //       const { unwrapApiResponse } = await import("../../../utils/apiResponse");
  //       const list = unwrapApiResponse(res.data);
  //       setOfficeList(Array.isArray(list) ? list : []);
  //     } catch (e) {
  //       console.error("Failed to load offices", e);
  //       setOfficeList([]);
  //     } finally {
  //       setLoadingOffices(false);
  //     }
  //   })();
  // }, []);

  /* ---------- REAL-TIME FIELD SETTER + VALIDATION ---------- */
  const setField = (key, value) => {
    let error = "";

    switch (key) {
      case "warehouseNameEnglish":
        if (value.length > 50)
          error = "Warehouse name (English) must be max 50 characters";
        else if (!ENGLISH_REGEX.test(value))
          error = "Only English characters allowed";
        break;

      case "warehouseNameHindi":
        if (value.length > 50) error = "Maximum 50 characters allowed";
        else if (!HINDI_REGEX.test(value)) error = "Only hindi characters allowed";
        break;

      case "address":
        if (value.length > 250) error = "Address must be under 250 characters";
        break;

      case "pincode":
        if (!/^[0-9]*$/.test(value)) error = "Only numbers allowed";
        else if (value.length > 6) error = "Pincode must be 6 digits";
        break;

      case "city":
        if (value.length > 100) error = "City must be at most 100 characters";
        break;

      case "contactPerson":
        if (!NO_NUM_REGEX.test(value))
          error = "Only English characters allowed";
        else if (value.length > 50)
          error = "Contact person name must be max 50 characters";
        break;

      case "contactMobile":
        if (!/^[0-9]*$/.test(value)) {
          error = "Only numbers allowed";
          break;
        }

        if (value.length > 10) {
          error = "Maximum 10 digits allowed";
          break;
        }

        if (value.length === 10) {

          // Must start from 6-9
          if (!INDIAN_MOBILE_REGEX.test(value)) {
            error = "Enter valid Indian mobile number";
            break;
          }

          // Reject same digit repeated (1111111111)
          if (/^(\d)\1{9}$/.test(value)) {
            error = "Invalid mobile number";
            break;
          }

          // Reject sequential numbers
          const sequences = [
            "0123456789",
            "1234567890",
            "9876543210"
          ];

          if (sequences.includes(value)) {
            error = "Invalid mobile number";
            break;
          }
        }

        break;

      default:
        break;
    }

    setModel((m) => ({ ...m, [key]: value }));
    setErrs((e) => ({ ...e, [key]: error }));
    if (key === "pincode") {
      latestPincodeRef.current = value;
      setPincodeVerified(false);
      setDistrict("");
      if (/^\d{6}$/.test(value)) {
        fetchPincode(value);
      }
    }
  };

  const fetchPincode = async (pinParam) => {
    const pin = (pinParam ?? model.pincode ?? "").trim();
    if (!/^\d{6}$/.test(pin)) {
      setErrs((e) => ({ ...e, pincode: "Enter a valid 6 digit pincode" }));
      setPincodeVerified(false);
      setDistrict("");
      return;
    }
    try {
      setFetchingPin(true);
      const res = await api.get(`/department/pincode/${pin}`);
      if (latestPincodeRef.current && latestPincodeRef.current !== pin) return;
      const { ok, message, payload } = unwrapPincodeLookup(res.data);
      if (!ok || !payload) {
        setPincodeVerified(false);
        setDistrict("");
        setErrs((e) => ({
          ...e,
          pincode: message || "Invalid pincode",
        }));
        return;
      }
      setPincodeVerified(true);
      setDistrict(payload.district || "");
      setErrs((e) => ({ ...e, pincode: "" }));
    } catch (err) {
      if (latestPincodeRef.current && latestPincodeRef.current !== pin) return;
      console.error("Pincode lookup failed", err);
      setPincodeVerified(false);
      setDistrict("");
      setErrs((e) => ({
        ...e,
        pincode: err.response?.data?.message || "Unable to verify pincode",
      }));
    } finally {
      setFetchingPin(false);
    }
  };

  // ---------------- VALIDATION (SUBMIT SAFETY) ----------------
  const validate = () => {
    const e = {};

    // if (!model.officeId) e.officeId = "Office is required";

    if (!model.warehouseNameEnglish.trim())
      e.warehouseNameEnglish = "Warehouse name is required in English";

    if (!model.warehouseNameHindi.trim())
      e.warehouseNameHindi = "Warehouse name is required in Hindi";

    if (!model.address.trim()) e.address = "Address is required";

    if (!/^[1-9]\d{5}$/.test((model.pincode || "").trim()))
      e.pincode = "Enter a valid 6 digit pincode (cannot start with 0)";
    else if (!pincodeVerified)
      e.pincode = "Please verify pincode before saving";

    if (!model.city.trim()) e.city = "City is required";
    else if (model.city.trim().length > 100)
      e.city = "City must be at most 100 characters";

    if (!model.contactPerson.trim())
      e.contactPerson = "Contact person is required";

    if (!model.contactMobile.trim())
      e.contactMobile = "Contact mobile is required";
    else if (!INDIAN_MOBILE_REGEX.test(model.contactMobile.trim()))
      e.contactMobile = "Enter valid Indian mobile number";

    setErrs((prev) => ({ ...prev, ...e }));
    return Object.keys(e).length === 0;
  };

  // ---------------- SUBMIT ----------------
  const submit = async () => {
    if (!validate()) return;

    const confirmMessage = "Are you sure you want to create Warehouse ?";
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
      // officeId: Number(model.officeId),
      warehouseNameEnglish: model.warehouseNameEnglish.trim(),
      warehouseNameHindi: model.warehouseNameHindi.trim(),
      address: model.address.trim(),
      pincode: model.pincode.trim(),
      city: model.city.trim(),
      contactPerson: model.contactPerson.trim(),
      contactMobile: model.contactMobile.trim(),
      createdBy: model.createdBy,
    };

    try {
      setSubmitting(true);
      const res = await api.post("/warehouse/add", payload);
      const { normalizeMutationResponse } = await import("../../../utils/apiResponse");
      const result = normalizeMutationResponse(res.data);
      if (!result.ok) {
        alert(result.message || "Failed to create & save warehouse");
        return;
      }
      setPincodeVerified(false);
      setDistrict("");
      alert(result.message || "Warehouse created successfully");
      navigate("/admin/viewWarehouse");
      setModel({
        officeId: "",
        warehouseNameEnglish: "",
        warehouseNameHindi: "",
        address: "",
        pincode: "",
        city: "",
        contactPerson: "",
        contactMobile: "",
        createdBy: user?.username || "",
      });
    } catch (e) {
      console.error("Save failed", e);
      alert("Failed to create & save warehouse");
    } finally {
      setSubmitting(false);
    }
  };

  const hasErrors = Object.values(errs).some((e) => e);

  return (
    <Container
      fluid
      className="p-40"
      style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
    >
      <Row className="mb-3">
        <Col>
          <h3 style={{ color: "#d63384", fontWeight: "bold" }}>
            Add Warehouse
          </h3>
        </Col>
      </Row>

      <Card className="shadow-sm">
        <Card.Body>
          <Row className="g-3">
            {/* Office */}
            {/* <Col md={6}>
              <Form.Label>
                Office <span className="text-danger">*</span>
              </Form.Label>
              <Form.Select
                value={model.officeId}
                onChange={(e) => setField("officeId", e.target.value)}
                isInvalid={!!errs.officeId}
                style={pink}
                disabled={loadingOffices}
              >
                <option value="">-- Select Office --</option>
                {officeList.map((o) => (
                  <option key={o.officeId} value={o.officeId}>
                    {o.officeName}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errs.officeId}
              </Form.Control.Feedback>
              {loadingOffices && <Spinner size="sm" className="mt-1" />}
            </Col> */}

            {/* Warehouse Name English */}
            <Col md={6}>
              <Form.Label>
                Warehouse Name (English) <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                maxLength={30}
                value={model.warehouseNameEnglish}
                onChange={(e) =>
                  setField("warehouseNameEnglish", e.target.value)
                }
                isInvalid={!!errs.warehouseNameEnglish}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.warehouseNameEnglish}
              </Form.Control.Feedback>
            </Col>

            {/* Warehouse Name Hindi */}
            <Col md={6}>
              <Form.Label>
                Warehouse Name (Hindi) <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                maxLength={30}
                value={model.warehouseNameHindi}
                onChange={(e) => setField("warehouseNameHindi", e.target.value)}
                isInvalid={!!errs.warehouseNameHindi}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.warehouseNameHindi}
              </Form.Control.Feedback>
            </Col>

            {/* Address */}
            <Col md={12}>
              <Form.Label>
                Address <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={model.address}
                maxLength={50}
                onChange={(e) => setField("address", e.target.value)}
                isInvalid={!!errs.address}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.address}
              </Form.Control.Feedback>
            </Col>

            <Col md={6}>
              <Form.Label>
                Pincode <span className="text-danger">*</span>
                {fetchingPin && <Spinner size="sm" className="ms-2" />}
              </Form.Label>
              <Form.Control
                type="text"
                maxLength={6}
                value={model.pincode}
                onChange={(e) =>
                  setField("pincode", e.target.value.replace(/\D/g, ""))
                }
                isInvalid={!!errs.pincode}
                isValid={pincodeVerified && !errs.pincode}
                style={pink}
              />
              {errs.pincode && (
                <div className="text-danger small mt-1">{errs.pincode}</div>
              )}
              {pincodeVerified && !errs.pincode && (
                <div className="text-success small mt-1">Pincode verified</div>
              )}
            </Col>

            <Col md={6}>
              <Form.Label>District</Form.Label>
              <Form.Control
                type="text"
                value={district}
                readOnly
                style={pink}
              />
            </Col>

            <Col md={6}>
              <Form.Label>
                City <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                maxLength={100}
                value={model.city}
                onChange={(e) => setField("city", e.target.value)}
                isInvalid={!!errs.city}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.city}
              </Form.Control.Feedback>
            </Col>
            <Col md={6} className="d-none d-md-block" />

            {/* Contact Person */}
            <Col md={6}>
              <Form.Label>
                Contact Person Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                value={model.contactPerson}
                maxLength={25}
                onChange={(e) => setField("contactPerson", e.target.value)}
                isInvalid={!!errs.contactPerson}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.contactPerson}
              </Form.Control.Feedback>
            </Col>

            {/* Contact Mobile */}
            <Col md={6}>
              <Form.Label>
                Contact Person Mobile No.<span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                maxLength={10}
                value={model.contactMobile}
                onChange={(e) => setField("contactMobile", e.target.value)}
                isInvalid={!!errs.contactMobile}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.contactMobile}
              </Form.Control.Feedback>
            </Col>
          </Row>

          <div className="d-flex gap-2 mt-4">
            <Button
              disabled={submitting || hasErrors}
              style={{ backgroundColor: "#ff66a3", border: "none" }}
              onClick={submit}
            >
              {submitting ? <Spinner size="sm" /> : "Save"}
            </Button>

            <Button
              variant="outline-secondary"
              onClick={() => navigate("/admin/dashboard")}
            >
              Cancel
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}
