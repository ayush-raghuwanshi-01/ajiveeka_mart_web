import React, { useState, useEffect, useContext } from "react";
import { Form, Button, Card, Spinner, Alert, Row, Col } from "react-bootstrap";
import SectionHeader from "../../../components/Shared/SectionHeader";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import {
  fetchDistrictDemography,
  fetchOfficeDemography,
  addDepartmentUser,
  selectDistrictsList,
  selectOfficesList,
  selectAddUserLoading,
  resetAddUserState,
  clearOffices,
} from "../../../features/department/departmentSlice";
import { AuthContext } from "../../../context/AuthContext";
import api from "../../../services/api";
import { API_BASE } from "../../../services/inventoryService";
import { toast } from "react-toastify";

function CreateOfficer() {
  const BASE_URL = process.env.REACT_APP_API_URL;

  const demography = JSON.parse(localStorage.getItem("demography") || "{}");

  const demographyTypeId = demography?.demographyTypeId;
  const isDistrict = demography.demographyTypeName === "District";
  const isAdmin = demography.demographyTypeName === "State";
  console.log("name -", demography.demographyTypeName);

  // const isdistrict = (demography?.demographyTypeName)

  const demographyDistrictId = demography?.demographyId;
  // const demographyType = demography?.demographyTypeName
  // console.log( "name",demography?.demographyTypeName);
  // console.log("demography?.demographyTypeId",demography?.demographyTypeId);
  console.log("isDistrict", isDistrict);
  console.log("demographyDistrictId", demographyDistrictId);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const districts = useSelector(selectDistrictsList);
  const offices = useSelector(selectOfficesList);
  const loading = useSelector(selectAddUserLoading);

  const [userType, setUserType] = useState(""); // department or warehouse or ruralmart
  const [name, setName] = useState("");
  const [designation, setDesignation] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [district, setDistrict] = useState("");
  const [office, setOffice] = useState("");
  const [serverMessage, setServerMessage] = useState("");
  const [serverVariant, setServerVariant] = useState("success");
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [blocks, setBlocks] = useState([]);
  const [block, setBlock] = useState("");

  const { user } = useContext(AuthContext);
  const demographyDistrictId1 = user.demography;
  console.log(demographyDistrictId1, "demographyDistrictId1");

  const [warehouseList, setWarehouseList] = useState();
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  const [loadingWarehouses, setLoadingWarehouses] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`${API_BASE}/api/warehouses`);
        setWarehouseList(res.data.content || []);
      } catch (e) {
        console.error("Failed to load warehouses", e);
        setWarehouseList([]);
      } finally {
        setLoadingWarehouses(false);
      }
    })();
  }, []);

  // Set district automatically if user is district type
  useEffect(() => {
    if (isDistrict) {
      setUserType("department");
      setDistrict(String(demographyDistrictId1));
    }
  }, [isDistrict, demographyDistrictId1]);

  // Fetch districts on mount
  useEffect(() => {
    dispatch(fetchDistrictDemography());
  }, [dispatch]);

  console.log("isAdmin", isAdmin);
  // Fetch blocks when district changes
  useEffect(() => {
    console.log("District changed:", district);

    if (isAdmin) {
      setBlocks([]);
      setBlock("");
      return;
    }

    if (district) {
      fetchBlocksForDistrict(district);
    } else {
      setBlocks([]);
      setBlock("");
    }
  }, [district]);

  const fetchBlocksForDistrict = async (districtId) => {
    if (!districtId) {
      setBlocks([]);
      setBlock("");
      return;
    }
    try {
      const res = await fetch(
        `${BASE_URL}/department/fetchBlockByDistrictSRLM/${districtId}`,
      );
      if (!res.ok) {
        setBlocks([]);
        return;
      }
      const data = await res.json();
      if (!data.aaData || !Array.isArray(data.aaData)) {
        setBlocks([]);
        return;
      }
      const blocksOptions = data.aaData.map((b) => ({
        value: b.demoGraphyId,
        label: b.demoGraphyNameEnglish,
      }));
      setBlocks(blocksOptions);
      setBlock("");
    } catch {
      setBlocks([]);
    }
  };

  // Fetch offices when block changes
  useEffect(() => {
    if (!block) {
      dispatch(clearOffices());
      setOffice("");
      return;
    }
    if (userType === "department" || userType === "ruralmart") {
      dispatch(fetchOfficeDemography(block));
      setOffice("");
    }
  }, [block, dispatch, userType]);

  // Fetch offices when district changes (if not district user)
  useEffect(() => {
    if (!district) {
      dispatch(clearOffices());
      setOffice("");
      return;
    }
    if (district && (userType === "department" || userType === "ruralmart")) {
      dispatch(fetchOfficeDemography(district));
      setOffice("");
    }
  }, [district, dispatch, userType]);

  // Reset messages on unmount
  useEffect(() => {
    return () => {
      dispatch(resetAddUserState());
    };
  }, [dispatch]);

  // Validation
  const validateField = (field, value) => {
    switch (field) {
      case "name":
        return /^[A-Za-z\s]{3,25}$/.test(value.trim())
          ? ""
          : "Name must be 3–25 english letters.";
      case "designation":
        return /^[A-Za-z\s]{3,25}$/.test(value.trim())
          ? ""
          : "Designation must be 3–25 english letters.";
      case "email": {
        const email = value.trim();

        if (email.length > 30) {
          return "Email address must be at most 30 characters long.";
        }

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? ""
          : "Please enter a valid email address.";
      }
      case "mobile": {
        const mobileValue = value.trim();
        if (!mobileValue) return "Please enter mobile number.";
        if (!/^[6-9]/.test(mobileValue))
          return "Mobile number must start with 6, 7, 8 or 9.";
        if (mobileValue.length !== 10)
          return "Mobile number must be exactly 10 digits.";
        return "";
      }
      case "district":
        // Only validate district if dropdown is visible (means user is NOT district type)
        if (!isDistrict) return value ? "" : "Please select a district.";
        else return "";
      case "office":
        return value ? "" : "Please select an office.";
      case "block":
        return value ? "" : "Please select a block.";
      case "warehouseId":
        return value ? "" : "Please select a warehouse.";

      default:
        return "";
    }
  };

  const handleChange = (field, value) => {
    if (submitted) setServerMessage(""); // clear server msg on change
    switch (field) {
      case "name":
        setName(value);
        break;
      case "designation":
        setDesignation(value);
        break;
      case "email":
        setEmail(value);
        break;
      case "mobile":
        setMobile(value);
        break;
      case "district":
        setDistrict(value);
        break;
      case "office":
        setOffice(value);
        break;
      case "userType":
        setUserType(value);
        setDistrict("");
        setOffice("");
        setBlock("");
        break;
      case "block":
        setBlock(value);
        break;
      default:
        break;
    }
    setErrors((prev) => ({
      ...prev,
      [field]: validateField(field, value),
    }));
  };

  const validateAll = () => {
    const newErrors = {
      name: validateField("name", name),
      designation: validateField("designation", designation),
      email: validateField("email", email),
      mobile: validateField("mobile", mobile),
    };
    if (userType === "department" || userType === "ruralmart") {
      if (!isDistrict) {
        newErrors.district = validateField("district", district);
      }
      // newErrors.block = validateField("block", block);
      newErrors.office = validateField("office", office);
    }
    if (userType === "warehouse") {
      newErrors.warehouseId = validateField("warehouseId", selectedWarehouse);
    }
    setErrors(newErrors);
    return Object.values(newErrors).every((err) => !err);
  };

  const resetForm = () => {
    setName("");
    setDesignation("");
    setEmail("");
    setMobile("");
    setDistrict("");
    setOffice("");
    setBlock("");
    setErrors({});
    setServerMessage("");
    setSubmitted(false);
    dispatch(resetAddUserState());
  };

  const handleCancel = () => {
    navigate("/admin/viewMyDepartmentUser");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) {
      toast.error("Kindly fill the form correctly.");
      return;
    }

    const selectedDistrict = districts.find(
      (d) => String(d.value) === String(district),
    );
    const selectedOffice = offices.find(
      (o) => String(o.value) === String(office),
    );

    const departmentDemoId = block
      ? Number(block)
      : Number(selectedDistrict?.value || demographyDistrictId1 || 0);

    const newOfficer = {
      selectedUserType: userType,
      isDistrictLogin: isDistrict,
      user: {
        name: name.trim(),
        emailId: email.trim(),
        mobileNo: mobile.trim(),
        district:
          userType === "warehouse"
            ? "15" // Madhya Pradesh state demography id
            : String(
                selectedDistrict?.value ||
                  demographyDistrictId1 ||
                  departmentDemoId ||
                  "",
              ),
      },
      warehouseId: Number(selectedWarehouse),
      designation: designation.trim(),
      office:
        userType === "department" || userType === "warehouse"
          ? {
              officeId: Number(selectedOffice?.value),
              demographyId:
                userType === "warehouse"
                  ? 15 // Madhya Pradesh state demography id
                  : departmentDemoId,
              subDepartmentId: 2,
            }
          : null,
    };

    const confirmMessage = "Are you sure you want to submit this officer?";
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

    setSubmitted(true);

    // try {
    //   const response = await dispatch(addDepartmentUser(newOfficer)).unwrap();
    //   if (response?.successMessage) {
    //     toast.success(response.successMessage);
    //     setServerMessage(response.successMessage);
    //     setServerVariant("success");
    //     setTimeout(() => {
    //       resetForm();
    //       setSelectedWarehouse("");
    //     }, 2000);
    //     navigate("/admin/viewMyDepartmentUser");
    //   } else if (response?.errorMessage) {
    //     setServerMessage(response.errorMessage);
    //     setServerVariant("danger");
    //     setSubmitted(false);
    //   }
    // } catch (err) {

    //   console.log("Error object:", err);

    //   const errorMsg =
    //     err?.errorMessage ||   // if backend sends directly
    //     err?.message ||        // fallback
    //     "Something went wrong! Please try again.";

    //   toast.error(errorMsg);

    //   setServerMessage(errorMsg);
    //   setServerVariant("danger");
    //   setSubmitted(false);
    // }

    try {
      const response = await dispatch(addDepartmentUser(newOfficer)).unwrap();

      // ✅ SUCCESS ALWAYS HERE
      toast.success(response?.successMessage || "User added successfully");

      setServerMessage(response.successMessage);
      setServerVariant("success");

      setTimeout(() => {
        resetForm();
        setSelectedWarehouse("");
      }, 2000);

      navigate("/admin/viewMyDepartmentUser");
    } catch (err) {
      console.log("Error object:", err);

      const errorMsg =
        err?.errorMessage ||
        err?.message ||
        "Something went wrong! Please try again.";

      toast.error(errorMsg);

      setServerMessage(errorMsg);
      setServerVariant("danger");
      setSubmitted(false);
    }
  };

  return (
    <>
      <SectionHeader title="Add User" />

      {serverMessage && <Alert variant={serverVariant}>{serverMessage}</Alert>}

      <Card className="shadow-sm mb-4">
        <Card.Body>
          <Form.Group>
            <Form.Label>
              <strong>Select User Type:</strong>
            </Form.Label>
            <div>
              <Form.Check
                inline
                label="Department User"
                type="radio"
                name="userType"
                value="department"
                checked={userType === "department"}
                disabled={submitted}
                onChange={(e) => handleChange("userType", e.target.value)}
              />
              {!isDistrict && (
                <Form.Check
                  inline
                  label="Warehouse User"
                  type="radio"
                  name="userType"
                  value="warehouse"
                  checked={userType === "warehouse"}
                  disabled={submitted}
                  onChange={(e) => handleChange("userType", e.target.value)}
                />
              )}

              {/* <Form.Check
                inline
                label="Rural Mart User"
                type="radio"
                name="userType"
                value="ruralmart"
                checked={userType === "ruralmart"}
                disabled={submitted}
                onChange={(e) => handleChange("userType", e.target.value)}
              /> */}
            </div>
          </Form.Group>
        </Card.Body>
      </Card>

      {userType && (
        <Alert style={{ backgroundColor: "#ffc0cb", color: "#000" }}>
          {userType === "department"
            ? "You are creating a Department User"
            : userType === "warehouse"
              ? "You are creating a Warehouse User"
              : "You are creating a Rural Mart User"}
        </Alert>
      )}

      {userType && (
        <Form onSubmit={handleSubmit}>
          <Card className="shadow-sm mb-4">
            <Card.Body>
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={name}
                      maxLength={25}
                      disabled={submitted}
                      onChange={(e) => handleChange("name", e.target.value)}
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
                      Designation <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={designation}
                      disabled={submitted}
                      maxLength={25}
                      onChange={(e) =>
                        handleChange("designation", e.target.value)
                      }
                      isInvalid={!!errors.designation}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.designation}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
              </Row>

              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      Email ID <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="email"
                      value={email}
                      disabled={submitted}
                      maxLength={30}
                      onChange={(e) => handleChange("email", e.target.value)}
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
                      Mobile Number <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={mobile}
                      disabled={submitted}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, ""); // digits only

                        if (value.length <= 10) {
                          handleChange("mobile", value);
                        }
                      }}
                      isInvalid={!!errors.mobile}
                    />

                    <Form.Control.Feedback type="invalid">
                      {errors.mobile}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
              </Row>

              {userType === "warehouse" && (
                <Row className="mb-3">
                  {/* Warehouse */}
                  <Col md={6}>
                    <Form.Label>
                      Warehouse <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      value={selectedWarehouse}
                      onChange={(e) => {
                        setSelectedWarehouse(e.target.value);
                        setErrors((prev) => ({
                          ...prev,
                          warehouseId: validateField(
                            "warehouseId",
                            e.target.value,
                          ),
                        }));
                      }}
                      isInvalid={!!errors.warehouseId}
                      disabled={loadingWarehouses}
                    >
                      <option value="">-- Select --</option>
                      {warehouseList.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      {errors.warehouseId}
                    </Form.Control.Feedback>
                    {loadingWarehouses && (
                      <Spinner size="sm" className="mt-1" />
                    )}
                  </Col>
                </Row>
              )}
              {(userType === "department" || userType === "ruralmart") && (
                <Row className="mb-3">
                  <Col md={6}>
                    {/* District dropdown ONLY if NOT district user */}
                    {!isDistrict && (
                      <Form.Group>
                        <Form.Label>
                          District <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Select
                          value={district}
                          disabled={submitted}
                          onChange={(e) =>
                            handleChange("district", e.target.value)
                          }
                          isInvalid={!!errors.district}
                        >
                          <option value="">Select</option>
                          {districts.map((d) => (
                            <option key={d.value} value={d.value}>
                              {d.label}
                            </option>
                          ))}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">
                          {errors.district}
                        </Form.Control.Feedback>
                      </Form.Group>
                    )}

                    {/* Block dropdown always visible */}
                    {isDistrict && (
                      <Form.Group>
                        <Form.Label>
                          Block <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Select
                          value={block}
                          disabled={submitted}
                          onChange={(e) =>
                            handleChange("block", e.target.value)
                          }
                          isInvalid={!!errors.block}
                        >
                          <option value="">Select</option>
                          {blocks.map((b) => (
                            <option key={b.value} value={b.value}>
                              {b.label}
                            </option>
                          ))}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">
                          {errors.block}
                        </Form.Control.Feedback>
                      </Form.Group>
                    )}
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Office <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        value={office}
                        disabled={submitted}
                        onChange={(e) => handleChange("office", e.target.value)}
                        isInvalid={!!errors.office}
                      >
                        <option value="">Select</option>
                        {offices.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errors.office}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>
              )}
            </Card.Body>
          </Card>

          <div className="d-flex justify-content-start mb-4">
            <Button
              type="submit"
              className="me-2 btn-pink"
              disabled={loading || submitted}
            >
              {loading ? <Spinner animation="border" size="sm" /> : "Submit"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="me-2"
              onClick={resetForm}
              disabled={loading}
            >
              Reset
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
        </Form>
      )}
    </>
  );
}

export default CreateOfficer;
