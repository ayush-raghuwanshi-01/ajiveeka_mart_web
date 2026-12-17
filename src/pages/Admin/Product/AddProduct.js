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
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import {
  fetchCategoriesWithChild,
  selectCategoriesWithChild,
  selectCategoriesWithChildLoading,
  selectCategoriesWithChildError,
  saveProduct,
  editProduct,
  selectSaveLoading,
  selectSaveError,
  selectSaveSuccessMessage,
  selectEditLoading,
  selectEditError,
  selectEditSuccessMessage,
  fetchProduct, // ✅ new
  selectProductDetail, // ✅ new
  selectProductDetailLoading, // ✅ new
  selectProductDetailError, // ✅ new
} from "../../../features/manageProduct/manageProductSlice"; // adjust path as needed

import { resetProductState } from "../../../features/manageProduct/manageProductSlice";
import {
  HINDI_TEXT_REGEX,
  AMOUNT_2DP_REGEX,
} from "../../../utils/validationConstants";

const MAX = {
  name: 50,
  metaTitle: 70,
  metaKeywords: 200,
  metaDescription: 300,
};

const AddProduct = () => {
  const handleBack = () => {
    navigate("/admin/manageProduct");
  };

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  // ✅ Check if editing
  const editProductState = location.state?.product || null;
  const isEditMode = Boolean(editProductState);

  // ✅ Product detail from thunk
  const productDetail = useSelector(selectProductDetail);
  const productDetailLoading = useSelector(selectProductDetailLoading);
  const productDetailError = useSelector(selectProductDetailError);

  // ✅ Form States
  const [productName, setProductName] = useState("");
  const [productNameHindi, setProductNameHindi] = useState("");
  const [defaultAmount, setDefaultAmount] = useState("");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [status, setStatus] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  // ✅ API & Meta states
  const categories = useSelector(selectCategoriesWithChild);
  const loadingCategories = useSelector(selectCategoriesWithChildLoading);
  const errorCategories = useSelector(selectCategoriesWithChildError);

  const saveLoading = useSelector(selectSaveLoading);
  const saveError = useSelector(selectSaveError);
  const saveSuccessMessage = useSelector(selectSaveSuccessMessage);

  const editLoading = useSelector(selectEditLoading);
  const editError = useSelector(selectEditError);
  const editSuccessMessage = useSelector(selectEditSuccessMessage);

  const [subCategories, setSubCategories] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // ✅ Tooltip helper
  const renderHelp = (text) => (
    <OverlayTrigger placement="right" overlay={<Tooltip>{text}</Tooltip>}>
      <span
        className="text-info ms-1"
        style={{ cursor: "pointer" }}
        aria-label="Help icon"
      >
        ℹ️
      </span>
    </OverlayTrigger>
  );

  // ==============================================
  // ✅ Load categories from slice
  // ==============================================
  useEffect(() => {
    dispatch(fetchCategoriesWithChild());
  }, [dispatch]);

  // ==============================================
  // ✅ Load subcategories on category change
  // ==============================================
  useEffect(() => {
    const selectedCat = categories.find((c) => c.id === Number(category));
    setSubCategories(selectedCat?.childList ?? []);
    if (!selectedCat) setSubCategory("");
  }, [category, categories]);

  // ==============================================
  // ✅ Prefill form when editing using fetchProduct
  // ==============================================
  useEffect(() => {
    if (isEditMode && editProductState.id) {
      console.log("editProductState", editProductState);
      dispatch(fetchProduct(editProductState.id));
    }
  }, [dispatch, editProductState]);

  useEffect(() => {
    if (productDetail) {
      setProductName(productDetail.productName || "");
      setProductNameHindi(productDetail.productNameHindi || "");
      setDefaultAmount(productDetail.defaultAmount || "");
      setStatus(productDetail.isEnabled || "");
      setCategory(productDetail.categoryId || "");
      setSubCategory(productDetail.subCategoryId || "");
      setMetaTitle(productDetail.metaTitle || "");
      setMetaKeywords(productDetail.metaKeywords || "");
      setMetaDescription(productDetail.metaDescription || "");
    }
  }, [productDetail]);

  // ✅ Validation
  const isProductNameValid = (name) =>
    /^[a-zA-Z0-9\s,.\-']{3,50}$/.test(name.trim());

  // Inline validation (skipped in edit mode: those fields are disabled)
  const amountError =
    !isEditMode && defaultAmount
      ? !AMOUNT_2DP_REGEX.test(String(defaultAmount).trim())
        ? "Enter a valid amount (max 2 decimals)."
        : Number(defaultAmount) <= 0
          ? "Amount must be greater than 0."
          : ""
      : "";

  const hindiError =
    !isEditMode &&
    productNameHindi.trim() &&
    !HINDI_TEXT_REGEX.test(productNameHindi.trim())
      ? "Only Hindi characters allowed."
      : "";

  // ✅ Reset form
  const resetForm = () => {
    setProductName("");
    setProductNameHindi("");
    setDefaultAmount("");
    setCategory("");
    setSubCategory("");
    setStatus("");
    setMetaTitle("");
    setMetaKeywords("");
    setMetaDescription("");
    setSuccessMessage("");
    setErrorMessage("");
  };

  // ✅ Clear redux state when opening in Add mode
useEffect(() => {
  if (!isEditMode) {
    dispatch(resetProductState());
    resetForm();
  }
}, [isEditMode, dispatch]);

  // ✅ Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");

    if (!isProductNameValid(productName)) {
      setErrorMessage("Invalid Product Name format.");
      return;
    }

    if (
      !category ||
      !subCategory ||
      !status ||
      !metaDescription.trim() ||
      !productNameHindi.trim() ||
      !defaultAmount
    ) {
      setErrorMessage("Please fill all required fields.");
      return;
    }

    if (!isEditMode && (amountError || hindiError)) {
      setErrorMessage(amountError || hindiError);
      return;
    }

    const confirmMessage = isEditMode
      ? "Are you sure you want to update this Product?"
      : "Are you sure you want to add this Product?";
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
      id: isEditMode ? productDetail?.id : undefined,
      categoryId: Number(category),
      subCategoryId: Number(subCategory),
      productName,
      isEnabled: status,
      metaTitle,
      metaKeywords,
      metaDescription,
      productNameHindi,
      defaultAmount,
    };

    try {
      if (isEditMode) {
        const data = await dispatch(editProduct(payload)).unwrap();
        if (data?.errorMessage) {
          setErrorMessage(data.errorMessage);
          await Swal.fire({
            icon: "error",
            title: "Cannot update",
            text: data.errorMessage,
          });
          return;
        }
        setSuccessMessage(
          data?.successMessage || editSuccessMessage || "✅ Product updated successfully!",
        );
      } else {
        const data = await dispatch(saveProduct(payload)).unwrap();
        if (data?.errorMessage) {
          setErrorMessage(data.errorMessage);
          await Swal.fire({
            icon: "error",
            title: "Cannot save",
            text: data.errorMessage,
          });
          return;
        }
        setSuccessMessage(
          data?.successMessage || saveSuccessMessage || "✅ Product added successfully!",
        );
      }

      setTimeout(() => {
        navigate("/admin/manageProduct");
      }, 1500);
    } catch (err) {
      console.error("Submit failed:", err);
      const msg =
        err?.errorMessage ||
        (typeof err === "string" ? err : null) ||
        "Failed to save product. Please try again.";
      setErrorMessage(msg);
      await Swal.fire({ icon: "error", title: "Cannot update", text: msg });
    }
  };

  // ✅ Cancel handler
  // const handleCancel = () => {
  //   if (
  //     window.confirm(
  //       "Are you sure you want to cancel? Unsaved data will be lost.",
  //     )
  //   ) {
  //     navigate("/admin/manageProduct");
  //   }
  // };

  const handleCancel = async () => {
    const result = await Swal.fire({
      title: "Confirm",
      text: "Are you sure you want to cancel? Unsaved data will be lost.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, cancel",
      cancelButtonText: "Stay",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (result.isConfirmed) navigate("/admin/manageProduct");
  };

  // ✅ Show spinner if product detail is loading
  if (isEditMode && productDetailLoading) {
    return <Spinner animation="border" />;
  }

  return (
    <>
      <SectionHeader title={isEditMode ? "Update Product" : "Add Product"} />
      <div className="d-flex justify-content-end mb-3">
        <Button
          variant="secondary"
          style={{
            backgroundColor: "#d63384",
            borderColor: "#d63384",
            color: "#fff",
            padding: "6px 12px",
            borderRadius: "4px",
          }}
          onClick={handleBack}
        >
          ← Back
        </Button>
      </div>

      {/* ✅ Feedback messages */}
      {successMessage && <Alert variant="success">{successMessage}</Alert>}
      {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}
      {(saveError || editError) && (
        <Alert variant="danger">{saveError || editError}</Alert>
      )}
      {errorCategories && <Alert variant="danger">{errorCategories}</Alert>}
      {productDetailError && (
        <Alert variant="danger">{productDetailError}</Alert>
      )}

      <Form onSubmit={handleSubmit}>
        <Card className="mb-4 shadow-sm">
          <Card.Body>
            {/* Category + Sub Category */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Category <span className="text-danger">*</span>
                    {renderHelp("Select the main category")}
                  </Form.Label>

                  {loadingCategories ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <Form.Select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      required
                      disabled={isEditMode}
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.categoryName}
                        </option>
                      ))}
                    </Form.Select>
                  )}
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Sub Category <span className="text-danger">*</span>
                    {renderHelp("Select a related sub-category")}
                  </Form.Label>

                  <Form.Select
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    required
                    disabled={isEditMode} // </Form.Group>={!category || subCategories.length === 0}
                  >
                    <option value="">Select Sub Category</option>
                    {subCategories.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.categoryName}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            {/* Product Name + Product Name Hindi */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group controlId="productName">
                  <Form.Label>
                    Product Name <span className="text-danger">*</span>
                    {renderHelp(
                      "3–50 characters; letters, numbers, spaces, commas, periods, dashes, apostrophes",
                    )}
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter product name"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    required
                    disabled={isEditMode}
                    maxLength={MAX.name}
                    isInvalid={productName && !isProductNameValid(productName)}
                  />
                  <Form.Control.Feedback type="invalid">
                    Product name must be 3–50 valid characters.
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="productNameHindi">
                  <Form.Label>
                    Product Name in Hindi <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter product name in Hindi"
                    value={productNameHindi}
                    onChange={(e) => setProductNameHindi(e.target.value)}
                    required
                    disabled={isEditMode}
                    maxLength={MAX.name}
                    isInvalid={!!hindiError}
                  />
                  <Form.Control.Feedback type="invalid">
                    {hindiError}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            {/* Default Amount + Status */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group controlId="defaultAmount">
                  <Form.Label>
                    Default Amount <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter default amount"
                    value={defaultAmount}
                    onChange={(e) => {
                      if (/^\d*\.?\d{0,2}$/.test(e.target.value))
                        setDefaultAmount(e.target.value);
                    }}
                    required
                    disabled={isEditMode}
                    isInvalid={!!amountError}
                  />
                  <Form.Control.Feedback type="invalid">
                    {amountError}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="status">
                  <Form.Label>
                    Status <span className="text-danger">*</span>
                    {renderHelp(
                      "Select whether this product is Active or Inactive",
                    )}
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

            {/* Meta Fields */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group controlId="metaTitle">
                  <Form.Label>
                    Meta Title {renderHelp("Optional title for SEO")}
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter meta title"
                    value={metaTitle}
                    disabled={isEditMode}
                    maxLength={MAX.metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="metaKeywords">
                  <Form.Label>
                    Meta Keywords {renderHelp("Comma-separated keywords")}
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter meta keywords"
                    value={metaKeywords}
                    disabled={isEditMode}
                    maxLength={MAX.metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>

            {/* Meta Description */}
            <Row>
              <Col>
                <Form.Group controlId="metaDescription">
                  <Form.Label>
                    Meta Description <span className="text-danger">*</span>
                    {renderHelp("Short description for SEO")}
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    placeholder="Enter meta description"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    required
                    disabled={isEditMode}
                    maxLength={MAX.metaDescription}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Buttons */}
        <div className="d-flex justify-content-start mb-5">
          <Button
            type="submit"
            className="me-2 btn-pink"
            disabled={saveLoading || editLoading}
          >
            {saveLoading || editLoading ? (
              <Spinner animation="border" size="sm" />
            ) : isEditMode ? (
              "Update Product"
            ) : (
              "Add Product"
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

export default AddProduct;
