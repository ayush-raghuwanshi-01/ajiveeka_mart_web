import React, { useState, useEffect } from "react";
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
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import {
  saveActivityCategory,
  fetchParentActivityCategories,
  selectParentCategories,
  resetSaveCategoryState,
  clearSelectedCategory,
  updateActivityCategory,
  selectManageActivityCategoryState,
} from "../../../features/ManageActivityCategory/ManageActivityCategorySlice";
import { CATEGORY_NAME_REGEX } from "../../../utils/validationConstants";

// ---------- Validation constants ----------
const NAME_REGEX = CATEGORY_NAME_REGEX;
const MAX = {
  name: 50,
  description: 500,
  metaTitle: 70,
  metaKeywords: 200,
  metaDescription: 300,
};

const AddActivityCategory = () => {
  const navigate = useNavigate();
  const { id } = useParams(); // category ID from URL if edit
  const dispatch = useDispatch();

  const parentCategories = useSelector(selectParentCategories) || [];
  const manageCategoryState = useSelector(selectManageActivityCategoryState);

  const location = useLocation();
  const categoryFromState = location.state?.category;
  const isEdit = !!categoryFromState;

  // Form states
  const [labelAsCategory, setLabelAsCategory] = useState("Parent");
  const [categoryName, setCategoryName] = useState("");
  const [parentCategory, setParentCategory] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Active");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  // Alerts state
  const [alertMessage, setAlertMessage] = useState("");
  const [alertVariant, setAlertVariant] = useState(""); // 'success' or 'danger'
  const [showAlert, setShowAlert] = useState(false);

  // Tooltip helper
  const renderHelp = (text) => (
    <OverlayTrigger placement="right" overlay={<Tooltip>{text}</Tooltip>}>
      <span className="text-info ms-1" style={{ cursor: "pointer" }}>
        ℹ️
      </span>
    </OverlayTrigger>
  );

  // Fetch parent categories
  useEffect(() => {
    dispatch(fetchParentActivityCategories());
    return () => {
      dispatch(resetSaveCategoryState());
      dispatch(clearSelectedCategory());
    };
  }, [dispatch]);

  // Populate form when editing
  useEffect(() => {
    if (categoryFromState) {
      setLabelAsCategory(categoryFromState.type === "0" ? "Parent" : "Child");
      setParentCategory(categoryFromState.parentId || "");
      setCategoryName(
        categoryFromState.categoryName ||
          categoryFromState.subCategoryName ||
          "",
      );
      setDescription(categoryFromState.description || "");
      setStatus(categoryFromState.status || "Active");
      setMetaTitle(categoryFromState.metaTitle || "");
      setMetaKeywords(categoryFromState.metaKeywords || "");
      setMetaDescription(categoryFromState.metaDescription || "");
    }
  }, [categoryFromState]);

  const resetForm = () => {
    if (isEdit && categoryFromState) {
      setLabelAsCategory(categoryFromState.type === "0" ? "Parent" : "Child");
      setParentCategory(categoryFromState.parentId || "");
      setCategoryName(
        categoryFromState.categoryName ||
          categoryFromState.subCategoryName ||
          "",
      );
      setDescription(categoryFromState.description || "");
      setStatus(categoryFromState.status || "Active");
      setMetaTitle(categoryFromState.metaTitle || "");
      setMetaKeywords(categoryFromState.metaKeywords || "");
      setMetaDescription(categoryFromState.metaDescription || "");
    } else {
      setLabelAsCategory("Parent");
      setCategoryName("");
      setParentCategory("");
      setDescription("");
      setStatus("Active");
      setMetaTitle("");
      setMetaKeywords("");
      setMetaDescription("");
    }
    setShowAlert(false);
    dispatch(resetSaveCategoryState());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowAlert(false);

    if (
      !categoryName.trim() ||
      !description.trim() ||
      !status ||
      !metaDescription.trim()
    ) {
      setAlertVariant("danger");
      setAlertMessage("Please fill all required fields.");
      setShowAlert(true);
      return;
    }

    if (!NAME_REGEX.test(categoryName.trim())) {
      setAlertVariant("danger");
      setAlertMessage(
        "Category name must be 3–50 characters (letters, numbers, spaces, . , - ' ( ) & /).",
      );
      setShowAlert(true);
      return;
    }

    if (!isEdit && labelAsCategory === "Child" && !parentCategory) {
      setAlertVariant("danger");
      setAlertMessage("Please select a Parent Category.");
      setShowAlert(true);
      return;
    }

    const confirmMessage = isEdit
      ? "Are you sure you want to update this Category?"
      : "Are you sure you want to add this Category?";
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

    const payload = isEdit
      ? {
          type: "0",
          id: Number(categoryFromState.id),
          categoryName: categoryName.trim(),
          description: description.trim(),
          status,
          metaTitle: metaTitle.trim(),
          metaKeywords: metaKeywords.trim(),
          metaDescription: metaDescription.trim(),
        }
      : {
          type: labelAsCategory === "Parent" ? "0" : "1",
          parentId: labelAsCategory === "Child" ? parentCategory : null,
          categoryName: categoryName.trim(),
          description: description.trim(),
          status,
          metaTitle: metaTitle.trim(),
          metaKeywords: metaKeywords.trim(),
          metaDescription: metaDescription.trim(),
        };

    try {
      if (isEdit) {
        await dispatch(updateActivityCategory(payload)).unwrap();
        setAlertVariant("success");
        setAlertMessage("Category updated successfully!");
      } else {
        await dispatch(saveActivityCategory(payload)).unwrap();
        setAlertVariant("success");
        setAlertMessage("Category added successfully!");
      }
      setShowAlert(true);
      // Hide alert after 5 seconds
      setTimeout(() => setShowAlert(false), 5000);
      setTimeout(() => navigate("/admin/activityCategory"), 1500);
    } catch (err) {
      console.error("Save failed:", err);
      setAlertVariant("danger");
      setAlertMessage("Failed to save category. Please try again.");
      setShowAlert(true);
      setTimeout(() => setShowAlert(false), 5000);
    }
  };

  // const handleCancel = () => {
  //   if (
  //     window.confirm(
  //       "Are you sure you want to cancel? Unsaved data will be lost.",
  //     )
  //   ) {
  //     navigate("/admin/activityCategory");
  //   }
  // };
  
  const handleCancel = async () => {
    const result = await Swal.fire({
      title: "Confirm",
      text: "Are you sure you want to cancel? Unsaved data will be lost.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Stay",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (result.isConfirmed) navigate("/admin/activityCategory");
  };

  return (
    <>
      <SectionHeader title={isEdit ? "Edit Category" : "Add Category"} />

      {showAlert && (
        <Alert
          variant={alertVariant}
          onClose={() => setShowAlert(false)}
          dismissible
        >
          {alertMessage}
        </Alert>
      )}

      <Form onSubmit={handleSubmit}>
        <Card className="mb-4 shadow-sm">
          <Card.Body>
            {!isEdit && (
              <>
                <Row className="mb-3">
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label>
                        Label as Category <span className="text-danger">*</span>
                        {renderHelp("Select Parent or Child")}
                      </Form.Label>
                      <div>
                        <Form.Check
                          inline
                          label="Parent"
                          type="radio"
                          value="Parent"
                          checked={labelAsCategory === "Parent"}
                          onChange={(e) => setLabelAsCategory(e.target.value)}
                        />
                        <Form.Check
                          inline
                          label="Child"
                          type="radio"
                          value="Child"
                          checked={labelAsCategory === "Child"}
                          onChange={(e) => setLabelAsCategory(e.target.value)}
                        />
                      </div>
                    </Form.Group>
                  </Col>
                </Row>

                {labelAsCategory === "Parent" && (
                  <Row className="mb-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Category Name <span className="text-danger">*</span>
                          {renderHelp("Enter parent category name")}
                        </Form.Label>
                        <Form.Control
                          type="text"
                          placeholder="Enter category name"
                          value={categoryName}
                          maxLength={MAX.name}
                          onChange={(e) => setCategoryName(e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                )}

                {labelAsCategory === "Child" && (
                  <Row className="mb-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Parent Category <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Select
                          value={parentCategory}
                          onChange={(e) => setParentCategory(e.target.value)}
                          required
                        >
                          <option value="">Select Parent Category</option>
                          {parentCategories.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.categoryName}
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Sub Category Name{" "}
                          <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          placeholder="Enter sub-category name"
                          value={categoryName}
                          maxLength={MAX.name}
                          onChange={(e) => setCategoryName(e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                )}
              </>
            )}

            {isEdit && (
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      Category Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={categoryName}
                      maxLength={MAX.name}
                      onChange={(e) => setCategoryName(e.target.value)}
                      required
                    />
                  </Form.Group>
                </Col>
              </Row>
            )}

            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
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

            <Row className="mb-3">
              <Col>
                <Form.Group>
                  <Form.Label>
                    Description <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={description}
                    maxLength={MAX.description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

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
                    rows={4}
                    value={metaDescription}
                    maxLength={MAX.metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <div className="d-flex justify-content-start mb-5">
          <Button
            type="submit"
            className="me-2 btn-pink"
            disabled={manageCategoryState.saveLoading}
          >
            {manageCategoryState.saveLoading ? (
              <Spinner animation="border" size="sm" />
            ) : isEdit ? (
              "Update Category"
            ) : (
              "Add Category"
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="me-2"
            onClick={resetForm}
          >
            RESET
          </Button>
          <Button type="button" variant="danger" onClick={handleCancel}>
            CANCEL
          </Button>
        </div>
      </Form>
    </>
  );
};

export default AddActivityCategory;
