import React, { useState, useEffect, useRef } from "react";
import {
  Form,
  Button,
  Card,
  OverlayTrigger,
  Tooltip,
  Spinner,
  Alert,
  Row,
  Col,
} from "react-bootstrap";
import SectionHeader from "../../../components/Shared/SectionHeader";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import {
  fetchActivityCategories,
  fetchActivitySubCategories,
  saveActivity,
  editActivity,
  selectManageActivityState,
  fetchActivityById,
} from "../../../features/ManageActivity/ManageActivitySlice";

// ---------- Validation constants ----------
const MAX = {
  name: 50,
  metaTitle: 70,
  metaKeywords: 200,
  metaDescription: 300,
};

const AddActivity = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const activityState = useSelector(selectManageActivityState);

  // Edit mode detection
  const editActivityData = location.state?.activity || null;
  const isEditMode = Boolean(editActivityData);

  // Form state
  const [activityName, setActivityName] = useState("");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [status, setStatus] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const hasPrefilledSubCategory = useRef(false);
  const renderHelp = (text) => (
    <OverlayTrigger placement="right" overlay={<Tooltip>{text}</Tooltip>}>
      <span className="text-info ms-1" style={{ cursor: "pointer" }}>
        ℹ️
      </span>
    </OverlayTrigger>
  );

  // ============================================
  // Load categories
  // ============================================
  useEffect(() => {
    setLoadingCategories(true);
    dispatch(fetchActivityCategories())
      .unwrap()
      .then((cats) => setCategories(cats || []))
      .catch(() => setErrorMessage("Failed to load categories."))
      .finally(() => setLoadingCategories(false));
  }, [dispatch]);

  // ======================================================
  // Load Subcategories when CATEGORY changes
  // FIXED: now handles edit mode properly
  // ======================================================
  useEffect(() => {
    if (!category) {
      setSubCategories([]);
      setSubCategory("");
      return;
    }

    const categoryId = Number(category);
    if (isNaN(categoryId)) return;

    dispatch(fetchActivitySubCategories(categoryId))
      .unwrap()
      .then((subs) => {
        setSubCategories(subs || []);

        if (
          isEditMode &&
          editActivityData?.subCategoryId &&
          !hasPrefilledSubCategory.current
        ) {
          setSubCategory(editActivityData.subCategoryId);
          hasPrefilledSubCategory.current = true;
        }
      })
      .catch((err) => {
        console.error("Failed to fetch subcategories:", err);
        setSubCategories([]);
        setSubCategory("");
      });
  }, [category, dispatch, isEditMode, editActivityData]);

  // ======================================================
  // Prefill fields on edit mode
  // ======================================================
  useEffect(() => {
    if (isEditMode && editActivityData?.id) {
      dispatch(fetchActivityById(editActivityData.id))
        .unwrap()
        .then((apiData) => {
          // Set all fields from API response
          setActivityName(apiData.activityName || "");
          setCategory(apiData.categoryId?.toString() || "");
          setSubCategory(apiData.subCategoryId?.toString() || "");
          setStatus(apiData.status || "");
          setMetaTitle(apiData.metaTitle || "");
          setMetaKeywords(apiData.metaKeywords || "");
          setMetaDescription(apiData.metaDescription || "");
        })
        .catch(() => {
          setErrorMessage("Failed to load activity details.");
        });
    }
  }, [isEditMode, editActivityData, dispatch]);

  const isActivityNameValid = (name) =>
    /^[a-zA-Z0-9\s,.\-']{3,50}$/.test(name.trim());

  const resetForm = () => {
    setActivityName("");
    setCategory("");
    setSubCategory("");
    setStatus("");
    setMetaTitle("");
    setMetaKeywords("");
    setMetaDescription("");
  };

  // ======================================================
  // SUBMIT - ADD or EDIT
  // ======================================================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!isActivityNameValid(activityName)) {
      setErrorMessage(
        "Invalid Activity Name(should have minimum 3 characters)",
      );
      return;
    }

    if (!category || !subCategory || !status || !metaDescription.trim()) {
      setErrorMessage("Please fill all required fields.");
      return;
    }

    const confirmMessage = isEditMode
      ? "Are you sure you want to update this Activity?"
      : "Are you sure you want to add this Activity?";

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
    if (!result.isConfirmed) return;

    setLoadingSubmit(true);

    const payload = {
      index: editActivityData?.index?.toString() ?? "",
      id: editActivityData?.id?.toString() ?? "",
      categoryId: category.toString(),
      subCategoryId: subCategory.toString(),
      activityName,
      status,
      metaTitle,
      metaKeywords,
      metaDescription,
      isEnabled: editActivityData?.isEnabled ?? "1",
    };

    try {
      if (isEditMode) {
        await dispatch(editActivity(payload)).unwrap();
        setSuccessMessage("Activity updated successfully!");
      } else {
        await dispatch(saveActivity(payload)).unwrap();
        setSuccessMessage("Activity added successfully!");
      }

      setTimeout(() => navigate("/admin/manageActivity"), 1200);
    } catch (err) {
      console.error("Error saving:", err);
      setErrorMessage("Error saving activity.");
    } finally {
      setLoadingSubmit(false);
    }
  };

  const handleCancel = () => navigate("/admin/manageActivity");

  return (
    <>
      <SectionHeader title={isEditMode ? "Update Activity" : "Add Activity"} />

      {successMessage && <Alert variant="success">{successMessage}</Alert>}
      {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}

      <Form onSubmit={handleSubmit}>
        <Card className="mb-4 shadow-sm">
          <Card.Body>
            {/* CATEGORY + SUBCATEGORY */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Category <span className="text-danger">*</span>
                  </Form.Label>

                  <Form.Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.categoryName}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Sub Category <span className="text-danger">*</span>
                  </Form.Label>

                  <Form.Select
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    required
                    disabled={!category}
                  >
                    <option value="">Select Sub Category</option>
                    {subCategories.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.subCategoryName}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            {/* ACTIVITY NAME + STATUS */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group controlId="activityName">
                  <Form.Label>
                    Activity Name <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={activityName}
                    maxLength={MAX.name}
                    onChange={(e) => setActivityName(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="status">
                  <Form.Label>
                    Status <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    required
                  >
                    <option value="">Select Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            {/* META FIELDS */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Meta Title</Form.Label>
                  <Form.Control
                    type="text"
                    value={metaTitle}
                    maxLength={MAX.metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Meta Keywords</Form.Label>
                  <Form.Control
                    type="text"
                    value={metaKeywords}
                    maxLength={MAX.metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col>
                <Form.Group>
                  <Form.Label>
                    Meta Description <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={metaDescription}
                    maxLength={MAX.metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* ACTION BUTTONS */}
        <div className="d-flex">
          <Button
            type="submit"
            className="me-2 btn-pink"
            disabled={loadingSubmit}
          >
            {loadingSubmit ? (
              <Spinner size="sm" />
            ) : isEditMode ? (
              "Update Activity"
            ) : (
              "Add Activity"
            )}
          </Button>

          <Button
            type="button"
            variant="secondary"
            className="me-2"
            onClick={resetForm}
          >
            Reset
          </Button>

          <Button type="button" variant="danger" onClick={handleCancel}>
            Cancel
          </Button>
        </div>
      </Form>
    </>
  );
};

export default AddActivity;
