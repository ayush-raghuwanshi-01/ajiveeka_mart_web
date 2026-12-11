import React, { useState, useEffect, useContext } from "react";
import {
  Form,
  Row,
  Col,
  Button,
  Spinner,
  Alert,
  Container,
} from "react-bootstrap";
import {
  getUserDetails,
  saveProfile,
  getSHGDetails,
  getCustomerDetails,
  updateSHGProfile,
  updateCustomerProfile,
  fetchDistrict,
  lookupPincode, // ✅ NEW
} from "../../services/EditProfileService";
import SectionHeader from "../../components/Shared/SectionHeader";
import { AuthContext } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
export default function EditProfile() {
  const nameRegex = /^[A-Za-z\s.-]+$/;
  const addressRegex = /^[A-Za-z0-9\s,.-]+$/;

  const [form, setForm] = useState({
    customerId: null,
    name: "",
    email: "",
    mobileNo: "",
    designation: "",
    alternateMobileNo: "",
    shgGroupCode: "",
    shgGroupName: "",
    firstName: "",
    lastName: "",
    gender: "",
    dob: "",
    address: {
      permanent: {
        state: "",
        district: "" /* city: "", */,
        pinCode: "",
        fullAddress: "",
        stateName: "",
        districtName: "",
        postOfficeName: "",
      },
      present: {
        state: "",
        district: "" /* city: "", */,
        pinCode: "",
        fullAddress: "",
        stateName: "",
        districtName: "",
        postOfficeName: "",
      },
    },
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverMessage, setServerMessage] = useState("");
  const [serverVariant, setServerVariant] = useState("success");
  const [sameAsPresent, setSameAsPresent] = useState(false);

  // ✅ pincode lookup states
  const [presentPostOffices, setPresentPostOffices] = useState([]);
  const [permanentPostOffices, setPermanentPostOffices] = useState([]);
  const [isPresentPinLoading, setIsPresentPinLoading] = useState(false);
  const [isPermanentPinLoading, setIsPermanentPinLoading] = useState(false);

  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const role = user?.role;

  // ===================== FETCH ON LOAD =====================
  useEffect(() => {
    if (role === "ROLE_DEPARTMENT" || role === "ROLE_WAREHOUSE") {
      fetchOnLoad();
    } else if (role === "ROLE_SHG") {
      const shgId = user?.username?.replace(/\D/g, "");
      fetchSHGDetails(shgId);
    } else if (role === "ROLE_CUSTOMER") {
      fetchCustomerDetails(user?.userId);
    }
  }, [role, user?.id]);

  const fetchOnLoad = async () => {
    try {
      const res = await getUserDetails();
      setForm({
        name: res.user?.name || "",
        email: res.user?.emailId || "",
        mobileNo: res.user?.mobileNo || "",
        designation: res.userDepartment?.designation || "",
        firstName: res.customer?.firstName || "",
        lastName: res.customer?.lastName || "",
        address: {
          permanent: res.customer?.permanentAddress || {
            state: "",
            district: "",
            pinCode: "",
            fullAddress: "",
            stateName: "",
            districtName: "",
            postOfficeName: "",
          },
          present: res.customer?.presentAddress || {
            state: "",
            district: "",
            pinCode: "",
            fullAddress: "",
            stateName: "",
            districtName: "",
            postOfficeName: "",
          },
        },
        shgGroupCode: res.shg?.groupCode || "",
        shgGroupName: res.shg?.groupName || "",
        alternateMobileNo: "",
      });
    } catch (err) {
      console.error("Error fetching user details", err);
    }
  };

  const fetchSHGDetails = async (shgId) => {
    try {
      const shgData = await getSHGDetails(shgId);
      if (!shgData) return;

      setForm({
        name: shgData.mobileHolderName || "",
        designation: shgData.mobileHolderDesignation || "",
        mobileNo: shgData.regMobileNo || "",
        alternateMobileNo: shgData.altMobileNo || "",
        shgGroupCode: shgData.shgGroupCode || "",
        shgGroupName: shgData.shgGroupNameRegistration || "",
        email: "",
        firstName: "",
        lastName: "",
        address: {
          permanent: {
            state: "",
            district: "",
            pinCode: "",
            fullAddress: "",
            stateName: "",
            districtName: "",
            postOfficeName: "",
          },
          present: {
            state: "",
            district: "",
            pinCode: "",
            fullAddress: "",
            stateName: "",
            districtName: "",
            postOfficeName: "",
          },
        },
      });
    } catch (err) {
      console.error("Error fetching SHG details", err);
    }
  };

  const fetchCustomerDetails = async (userId) => {
    try {
      const customerData = await getCustomerDetails(userId);
      if (!customerData) return;

      const present = customerData.address?.present || {};
      const permanent = customerData.address?.permanent || {};

      setForm((prev) => ({
        ...prev,
        customerId: customerData.id || null,
        firstName: customerData.firstName || "",
        lastName: customerData.lastName || "",
        mobileNo: customerData.mobile || "",
        email: customerData.email || "",
        gender: customerData.gender || "",
        dob: customerData.dob || "",
        address: {
          present: {
            state: present.state || "", // stateId
            district: present.district || "", // districtId
            pinCode: present.pinCode || "",
            fullAddress: present.fullAddress || "",
            stateName: present.stateName || "",
            districtName: present.districtName || "",
            postOfficeName: present.postOfficeName || "",
          },
          permanent: {
            state: permanent.state || "",
            district: permanent.district || "",
            pinCode: permanent.pinCode || "",
            fullAddress: permanent.fullAddress || "",
            stateName: permanent.stateName || "",
            districtName: permanent.districtName || "",
            postOfficeName: permanent.postOfficeName || "",
          },
        },
      }));

      // ✅ preload PO dropdowns using pincode
      if (present.pinCode && String(present.pinCode).length === 6) {
        fetchPincodeDetails(
          String(present.pinCode),
          "present",
          present.postOfficeName || "",
        );
      }
      if (permanent.pinCode && String(permanent.pinCode).length === 6) {
        fetchPincodeDetails(
          String(permanent.pinCode),
          "permanent",
          permanent.postOfficeName || "",
        );
      }
    } catch (err) {
      console.error("Error fetching Customer details", err);
    }
  };

  // ============================================================
  //               LIVE FIELD VALIDATION
  // ============================================================
  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));

    setErrors((prev) => {
      const updated = { ...prev };

      if (field === "mobileNo") {
        if (!value) updated.mobileNo = "Mobile is required";
        else if (!/^[6-9]\d{9}$/.test(value))
          updated.mobileNo =
            "Mobile must be 10 digits starting with 6, 7, 8 or 9";
        else delete updated.mobileNo;
      }

      if (field === "alternateMobileNo") {
        if (value && !/^[6-9]\d{9}$/.test(value))
          updated.alternateMobileNo =
            "Alternate mobile must be 10 digits starting with 6, 7, 8 or 9";
        else delete updated.alternateMobileNo;
      }

      if (field === "email") {
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/;
        if (value && !emailRegex.test(value))
          updated.email = "Invalid email format";
        else delete updated.email;
      }

      if (["name", "designation"].includes(field)) {
        if (!value.trim())
          updated[field] =
            `${field === "name" ? "Name" : "Designation"} is required`;
        else if (!nameRegex.test(value))
          updated[field] = "Only letters, spaces, dots and hyphens allowed";
        else delete updated[field];
      }

      return updated;
    });
  };

  // address textarea validation
  const updateAddressField = (type, field, value) => {
    setForm((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        [type]: { ...prev.address[type], [field]: value },
      },
    }));

    setErrors((prev) => {
      const updated = { ...prev };
      const key = `${type}Address`;

      if (!value.trim())
        updated[key] =
          `${type === "permanent" ? "Permanent" : "Present"} address is required`;
      else if (!addressRegex.test(value))
        updated[key] =
          "Address can contain letters, numbers, spaces, commas, dots, hyphens";
      else delete updated[key];

      return updated;
    });
  };

  const updateAddressSimpleField = (type, field, value) => {
    setForm((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        [type]: { ...prev.address[type], [field]: value },
      },
    }));

    setErrors((prev) => {
      const updated = { ...prev };
      const key = `${type}${field.charAt(0).toUpperCase() + field.slice(1)}`;
      delete updated[key];
      return updated;
    });
  };

  // ============================================================
  //               PINCODE LOOKUP (DB)
  // ============================================================
  const resetAddressDerived = (type) => {
    if (type === "present") setPresentPostOffices([]);
    else setPermanentPostOffices([]);

    setForm((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        [type]: {
          ...prev.address[type],
          stateName: "",
          districtName: "",
          postOfficeName: "",
          // keep state/district ids cleared (will re-set after lookup)
          state: "",
          district: "",
        },
      },
    }));
  };

  const fetchPincodeDetails = async (
    pin,
    type,
    preselectPostOfficeName = "",
  ) => {
    if (!/^\d{6}$/.test(pin)) return;

    try {
      type === "present"
        ? setIsPresentPinLoading(true)
        : setIsPermanentPinLoading(true);

      const data = await lookupPincode(pin); // {status, state, district, postOffices}
      if (!data || String(data.status).toLowerCase() !== "success") {
        toast.error(data?.message || "Invalid pincode");
        resetAddressDerived(type);
        return;
      }

      const stateName = data.state || "";
      const districtName = data.district || "";

      // districtId mapping (by district name)
      //const districtId = findDistrictIdByName(districtName);
      const districtId = data.districtId || "";
      // PO list
      const poList = Array.isArray(data.postOffices) ? data.postOffices : [];
      if (type === "present") setPresentPostOffices(poList);
      else setPermanentPostOffices(poList);

      setForm((prev) => ({
        ...prev,
        address: {
          ...prev.address,
          [type]: {
            ...prev.address[type],
            // ✅ store state/district IDs as before (MP => "1")
            state: stateName ? "1" : "", // your system currently MP only
            district: districtId ? String(districtId) : "",
            stateName: stateName,
            districtName: districtName,
            postOfficeName: preselectPostOfficeName || "", // keep blank until user selects
          },
        },
      }));

      // Same as present sync
      if (type === "present" && sameAsPresent) {
        setPermanentPostOffices(poList);
        setForm((prev) => ({
          ...prev,
          address: {
            ...prev.address,
            permanent: {
              ...prev.address.permanent,
              pinCode: pin,
              state: stateName ? "1" : "",
              district: districtId ? String(districtId) : "",
              stateName: stateName,
              districtName: districtName,
              postOfficeName: "",
              fullAddress: prev.address.present.fullAddress,
            },
          },
        }));
      }
    } catch (e) {
      console.error("Pincode lookup failed:", e);
      toast.error("Pincode lookup failed!");
      resetAddressDerived(type);
    } finally {
      type === "present"
        ? setIsPresentPinLoading(false)
        : setIsPermanentPinLoading(false);
    }
  };

  // ============================================================
  //               SAME AS PRESENT
  // ============================================================
  const handleSameAsPresentChange = (checked) => {
    setSameAsPresent(checked);
    if (checked) {
      // copy full address + pin derived fields + PO list/selection
      setPermanentPostOffices(presentPostOffices);
      setForm((prev) => ({
        ...prev,
        address: {
          ...prev.address,
          permanent: { ...prev.address.present },
        },
      }));
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated.permanentAddress;
        delete updated.permanentState;
        delete updated.permanentDistrict;
        delete updated.permanentPinCode;
        delete updated.permanentPostOfficeName;
        return updated;
      });
    }
  };

  // ============================================================
  //               SUBMIT VALIDATION
  // ============================================================
  const validate = () => {
    const newErrors = {};

    if (!form.mobileNo) newErrors.mobileNo = "Mobile is required";
    else if (!/^[6-9]\d{9}$/.test(form.mobileNo))
      newErrors.mobileNo =
        "Mobile must be 10 digits starting with 6, 7, 8 or 9";

    if (form.email && !/\S+@\S+\.\S+/.test(form.email))
      newErrors.email = "Email is invalid";

    if (form.alternateMobileNo && !/^[6-9]\d{9}$/.test(form.alternateMobileNo))
      newErrors.alternateMobileNo =
        "Alternate mobile must be 10 digits starting with 6, 7, 8 or 9";
    if (role === "ROLE_CUSTOMER") {
      // Present
      if (!form.address.present.pinCode)
        newErrors.presentPinCode = "Present pin code is required";
      if (String(form.address.present.pinCode).length !== 6)
        newErrors.presentPinCode = "Present pin code must be 6 digits";
      if (!form.address.present.stateName)
        newErrors.presentState = "State will auto-fill from pincode";
      if (!form.address.present.districtName)
        newErrors.presentDistrict = "District will auto-fill from pincode";
      if (!form.address.present.postOfficeName)
        newErrors.presentPostOfficeName = "Please select Present Post Office";
      if (!form.address.present.fullAddress.trim())
        newErrors.presentAddress = "Present full address is required";

      // Permanent (if not same)
      if (!sameAsPresent) {
        if (!form.address.permanent.pinCode)
          newErrors.permanentPinCode = "Permanent pin code is required";
        if (String(form.address.permanent.pinCode).length !== 6)
          newErrors.permanentPinCode = "Permanent pin code must be 6 digits";
        if (!form.address.permanent.stateName)
          newErrors.permanentState = "State will auto-fill from pincode";
        if (!form.address.permanent.districtName)
          newErrors.permanentDistrict = "District will auto-fill from pincode";
        if (!form.address.permanent.postOfficeName)
          newErrors.permanentPostOfficeName =
            "Please select Permanent Post Office";
        if (!form.address.permanent.fullAddress.trim())
          newErrors.permanentAddress = "Permanent full address is required";
      }
    }

    return newErrors;
  };

  // ============================================================
  //               PAYLOAD BUILDERS
  // ============================================================
  const buildProfilePayload = (form) => ({
    user: { name: form.name, mobileNo: form.mobileNo, emailId: form.email },
    userDepartment: { certificate: null },
    designation: form.designation,
  });

  // ✅ IMPORTANT: duplicate "address:" removed, and names/PO included
  const buildCustomerUpdatePayload = (form) => ({
    id: form.customerId,
    firstName: form.firstName,
    lastName: form.lastName,
    mobile: form.mobileNo,
    email: form.email,
    address: {
      present: {
        state: form.address.present.state || "1",
        district: form.address.present.district || null,
        pinCode: form.address.present.pinCode,
        fullAddress: form.address.present.fullAddress,
        stateName: form.address.present.stateName,
        districtName: form.address.present.districtName,
        postOfficeName: form.address.present.postOfficeName,
        // city: "" // not available
      },
      permanent: {
        state: form.address.permanent.state || "1",
        district: form.address.permanent.district || null,
        pinCode: form.address.permanent.pinCode,
        fullAddress: form.address.permanent.fullAddress,
        stateName: form.address.permanent.stateName,
        districtName: form.address.permanent.districtName,
        postOfficeName: form.address.permanent.postOfficeName,
        // city: ""
      },
    },
  });

  // ============================================================
  //               SUBMIT HANDLER
  // ============================================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    //    if (!window.confirm("Are you sure you want to save these changes?")) return;

    const result = await Swal.fire({
      title: "Confirm",
      text: "Are you sure you want to save these changes?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, save",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) return;

    setLoading(true);

    try {
      let response;
      if (role === "ROLE_SHG") response = await updateSHGProfile(form);
      else if (role === "ROLE_CUSTOMER")
        response = await updateCustomerProfile(
          buildCustomerUpdatePayload(form),
        );
      else response = await saveProfile(buildProfilePayload(form));

      // if (response?.successMessage) {
      //   setServerMessage(response.successMessage);
      //   setServerVariant("success");
      //   setTimeout(() => {
      //     setServerMessage("");
      //     if (
      //       role === "ROLE_DEPARTMENT" ||
      //       role === "ROLE_WAREHOUSE" ||
      //       role === "ROLE_SHG"
      //     )
      //       navigate("/admin");
      //     else navigate("/");
      //   }, 2000);
      // } else if (response?.errorMessage) {
      //   setServerMessage(response.errorMessage);
      //   setServerVariant("danger");
      // }
      if (response?.successMessage) {
        await Swal.fire({
          icon: "success",
          title: "Profile Updated Successfully!",
          // text: response.successMessage || "Your profile has been updated.",
          confirmButtonColor: "#28a745",
        });

        if (
          role === "ROLE_DEPARTMENT" ||
          role === "ROLE_WAREHOUSE" ||
          role === "ROLE_SHG"
        ) {
          navigate("/admin");
        } else {
          navigate("/");
        }
      } else if (response?.errorMessage) {
        Swal.fire({
          icon: "error",
          title: "Update Failed",
          text: response.errorMessage,
          confirmButtonColor: "#dc3545",
        });
      }
    } catch (err) {
      console.error("Update failed:", err);
      setServerMessage("Something went wrong! Please try again.");
      setServerVariant("danger");
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  //                            JSX
  // ============================================================
  return (
    <div className="form-bg py-4">
      <Container>
        <div className="form-card p-4 shadow-sm bg-white rounded">
          <SectionHeader title="Edit Profile" />
          {serverMessage && (
            <Alert variant={serverVariant}>{serverMessage}</Alert>
          )}

          <Form onSubmit={handleSubmit}>
            <Row className="g-3">
              {/* =================== DEPARTMENT / WAREHOUSE =================== */}
              {["ROLE_DEPARTMENT", "ROLE_WAREHOUSE"].includes(role) && (
                <>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Name <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        isInvalid={!!errors.name}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.name}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Email <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        value={form.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        isInvalid={!!errors.email}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.email}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Designation <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        value={form.designation}
                        onChange={(e) =>
                          updateField("designation", e.target.value)
                        }
                        isInvalid={!!errors.designation}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.designation}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Mobile Number <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        maxLength={10}
                        value={form.mobileNo}
                        onChange={(e) =>
                          updateField("mobileNo", e.target.value)
                        }
                        isInvalid={!!errors.mobileNo}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.mobileNo}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </>
              )}

              {/* ============================== SHG ============================== */}
              {role === "ROLE_SHG" && (
                <>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Mobile Holder Name{" "}
                        <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        isInvalid={!!errors.name}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.name}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Mobile Holder Designation{" "}
                        <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        value={form.designation}
                        onChange={(e) =>
                          updateField("designation", e.target.value)
                        }
                        isInvalid={!!errors.designation}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.designation}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Registered Mobile Number{" "}
                        <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        maxLength={10}
                        value={form.mobileNo}
                        onChange={(e) =>
                          updateField("mobileNo", e.target.value)
                        }
                        isInvalid={!!errors.mobileNo}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.mobileNo}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Alternate Mobile Number</Form.Label>
                      <Form.Control
                        maxLength={10}
                        value={form.alternateMobileNo}
                        onChange={(e) =>
                          updateField("alternateMobileNo", e.target.value)
                        }
                        isInvalid={!!errors.alternateMobileNo}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.alternateMobileNo}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>SHG Group Code</Form.Label>
                      <Form.Control value={form.shgGroupCode} disabled />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>SHG Group Name</Form.Label>
                      <Form.Control value={form.shgGroupName} disabled />
                    </Form.Group>
                  </Col>
                </>
              )}
              {/* ============ CUSTOMER ONLY SECTION UPDATED ============ */}
              {role === "ROLE_CUSTOMER" && (
                <>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>First Name</Form.Label>
                      <Form.Control value={form.firstName} readOnly disabled />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Last Name</Form.Label>
                      <Form.Control value={form.lastName} readOnly disabled />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Gender</Form.Label>
                      <Form.Control
                        value={form.gender || "-"}
                        readOnly
                        disabled
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Date of Birth</Form.Label>
                      <Form.Control
                        type="date"
                        value={form.dob ? form.dob.split("T")[0] : ""}
                        readOnly
                        disabled
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Mobile Number</Form.Label>
                      <Form.Control value={form.mobileNo} disabled />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Email <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        value={form.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        isInvalid={!!errors.email}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.email}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  {/* PRESENT */}
                  <Col xs={12}>
                    <h5 className="mt-3 mb-2">🏠 Present Address</h5>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Pin Code <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        maxLength={6}
                        placeholder="Enter pincode"
                        value={form.address.present.pinCode}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, "");
                          updateAddressSimpleField("present", "pinCode", v);
                          // reset dependent fields
                          setForm((prev) => ({
                            ...prev,
                            address: {
                              ...prev.address,
                              present: {
                                ...prev.address.present,
                                postOfficeName: "",
                                stateName: "",
                                districtName: "",
                                state: "",
                                district: "",
                              },
                            },
                          }));
                          setSameAsPresent(false);
                          if (v.length === 6) fetchPincodeDetails(v, "present");
                          if (v.length < 6) resetAddressDerived("present");
                        }}
                        isInvalid={!!errors.presentPinCode}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.presentPinCode}
                      </Form.Control.Feedback>
                      {isPresentPinLoading && (
                        <div className="small text-muted mt-1">
                          Fetching details...
                        </div>
                      )}
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Post Office <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Select
                        value={form.address.present.postOfficeName}
                        disabled={presentPostOffices.length === 0}
                        onChange={(e) =>
                          updateAddressSimpleField(
                            "present",
                            "postOfficeName",
                            e.target.value,
                          )
                        }
                        isInvalid={!!errors.presentPostOfficeName}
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
                            {po.name}{" "}
                            {po.branchType ? `(${po.branchType})` : ""}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errors.presentPostOfficeName}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>State</Form.Label>
                      <Form.Control
                        value={form.address.present.stateName || ""}
                        disabled
                        placeholder="State will auto-fill"
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>District</Form.Label>
                      <Form.Control
                        value={form.address.present.districtName || ""}
                        disabled
                        placeholder="District will auto-fill"
                      />
                    </Form.Group>
                  </Col>

                  {/* CITY REMOVED */}
                  {/*
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>City</Form.Label>
                      <Form.Control value={form.address.present.city} disabled />
                    </Form.Group>
                  </Col>
                  */}

                  <Col xs={12}>
                    <Form.Group>
                      <Form.Label>
                        Full Address <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={3}
                        placeholder="Enter full address"
                        value={form.address.present.fullAddress}
                        onChange={(e) =>
                          updateAddressField(
                            "present",
                            "fullAddress",
                            e.target.value,
                          )
                        }
                        isInvalid={!!errors.presentAddress}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.presentAddress}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col xs={12} className="mt-3">
                    <Form.Check
                      type="checkbox"
                      label="Same as Present Address"
                      checked={sameAsPresent}
                      onChange={(e) =>
                        handleSameAsPresentChange(e.target.checked)
                      }
                    />
                  </Col>

                  {/* PERMANENT */}
                  <Col xs={12} className="mt-4">
                    <h5>🏠 Permanent Address</h5>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Pin Code <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        maxLength={6}
                        placeholder="Enter pincode"
                        value={form.address.permanent.pinCode}
                        disabled={sameAsPresent}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, "");
                          updateAddressSimpleField("permanent", "pinCode", v);
                          setForm((prev) => ({
                            ...prev,
                            address: {
                              ...prev.address,
                              permanent: {
                                ...prev.address.permanent,
                                postOfficeName: "",
                                stateName: "",
                                districtName: "",
                                state: "",
                                district: "",
                              },
                            },
                          }));
                          if (v.length === 6)
                            fetchPincodeDetails(v, "permanent");
                          if (v.length < 6) resetAddressDerived("permanent");
                        }}
                        isInvalid={!!errors.permanentPinCode}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.permanentPinCode}
                      </Form.Control.Feedback>
                      {isPermanentPinLoading && (
                        <div className="small text-muted mt-1">
                          Fetching details...
                        </div>
                      )}
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Post Office <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Select
                        value={form.address.permanent.postOfficeName}
                        disabled={
                          sameAsPresent || permanentPostOffices.length === 0
                        }
                        onChange={(e) =>
                          updateAddressSimpleField(
                            "permanent",
                            "postOfficeName",
                            e.target.value,
                          )
                        }
                        isInvalid={!!errors.permanentPostOfficeName}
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
                            {po.name}{" "}
                            {po.branchType ? `(${po.branchType})` : ""}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errors.permanentPostOfficeName}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>State</Form.Label>
                      <Form.Control
                        value={form.address.permanent.stateName || ""}
                        disabled
                        placeholder="State will auto-fill"
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>District</Form.Label>
                      <Form.Control
                        value={form.address.permanent.districtName || ""}
                        disabled
                        placeholder="District will auto-fill"
                      />
                    </Form.Group>
                  </Col>

                  {/* CITY REMOVED */}
                  {/*
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>City</Form.Label>
                      <Form.Control value={form.address.permanent.city} disabled />
                    </Form.Group>
                  </Col>
                  */}

                  <Col xs={12}>
                    <Form.Group>
                      <Form.Label>
                        Full Address <span style={{ color: "red" }}>*</span>
                      </Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={3}
                        placeholder="Enter full address"
                        value={form.address.permanent.fullAddress}
                        onChange={(e) =>
                          updateAddressField(
                            "permanent",
                            "fullAddress",
                            e.target.value,
                          )
                        }
                        isInvalid={!!errors.permanentAddress}
                        disabled={sameAsPresent}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.permanentAddress}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </>
              )}

              <Col xs={12} className="mt-4">
                <Button
                  type="submit"
                  disabled={loading}
                  className="d-flex align-items-center gap-2"
                >
                  Update {loading && <Spinner animation="border" size="sm" />}
                </Button>
              </Col>
            </Row>
          </Form>
        </div>
      </Container>
    </div>
  );
}
