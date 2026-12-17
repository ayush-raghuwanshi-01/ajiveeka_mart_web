import { useState, useEffect, useRef, useMemo } from "react";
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
import { sanitizeObject } from "../../../utils/security";
import {
  saveCategory,
  updateCategory,
  fetchParentCategories,
} from "../../../features/manageCategory/manageCategorySlice";
import { getCategories } from "../../../services/categoryService";
import { toast } from "react-toastify";
import { CATEGORY_NAME_REGEX } from "../../../utils/validationConstants";

// ---------- Validation constants ----------
const NAME_REGEX = CATEGORY_NAME_REGEX;
const MAX_TAX = 50; // CGST mirrors SGST and IGST = SGST + CGST, so IGST stays <= 100
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/bmp"];
const MAX_IMAGE_MB = 2;
const MAX = {
  name: 50,
  description: 250,
  metaTitle: 70,
  metaKeywords: 200,
  metaDescription: 250,
};

const AddProductCategory = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const editData = useMemo(() => {
    return location.state?.category
      ? sanitizeObject(location.state.category)
      : null;
  }, [location.state]);

  const isEdit = Boolean(editData);

  // ------------------ Form State ------------------
  const [labelAsCategory, setLabelAsCategory] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryNameHindi, setCategoryNameHindi] = useState("");
  const [parentCategory, setParentCategory] = useState("");
  const [subCategoryName, setSubCategoryName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [featureCategory, setFeatureCategory] = useState("");
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [orderBy, setOrderBy] = useState("");
  const [categories, setCategories] = useState([]);
  const [orderOptions, setOrderOptions] = useState([]);

  // ------------------ GST & HSN ------------------
  const [hsnCode, setHsnCode] = useState(editData?.hsnCode || "");
  const [sgst, setSgst] = useState(editData?.sgst ?? "");
  const [cgst, setCgst] = useState(editData?.cgst ?? "");
  const [igst, setIgst] = useState(editData?.igst ?? 0);

  // ------------------ IMAGE ------------------
  const fileInputRef = useRef(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [existingImageName, setExistingImageName] = useState("");

  const { parentCategories } = useSelector((state) => state.manageCategory);

  const handleBack = () => navigate(-1);

  useEffect(() => {
    dispatch(fetchParentCategories());
  }, [dispatch]);

  useEffect(() => {
    (async () => {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    })();
  }, []);

  const handleNumericInput = (value, setter) => {
    if (value === "") {
      setter(""); // allow empty
      return;
    }

    const num = parseFloat(value);
    if (!isNaN(num) && num >= 0) setter(num);
  };
  useEffect(() => {
    const safeSgst = parseFloat(sgst) || 0;
    const safeCgst = parseFloat(cgst) || 0;

    const total = safeSgst + safeCgst;

    //  Never allow negative IGST
    setIgst(total >= 0 ? total : 0);
  }, [sgst, cgst]);

  useEffect(() => {
    if (isEdit && labelAsCategory === "Parent") return;
    if (
      labelAsCategory === "Child" &&
      parentCategory &&
      parentCategories?.length
    ) {
      const parent = parentCategories.find(
        (p) => String(p.id) === String(parentCategory),
      );

      if (parent) {
        setHsnCode(parent.hsnCode || "");
        setSgst(Number(parent.sgst) || 0);
        setCgst(Number(parent.cgst) || 0);
        setIgst(Number(parent.sgst || 0) + Number(parent.cgst || 0));
      }
    }

    if (labelAsCategory === "Parent") {
      setHsnCode("");
      setSgst(0);
      setCgst(0);
      setIgst(0);
    }
  }, [labelAsCategory, parentCategory, parentCategories]);

  // ------------------ ORDER BY ------------------
  useEffect(() => {
    if (!labelAsCategory) {
      setOrderOptions([]);
      setOrderBy("");
      return;
    }

    let orders = [];

    if (labelAsCategory === "Parent") {
      orders = categories
        .filter((c) => c.parentId === 0)
        .map((c) => Number(c.orderBy) || 0);
    }

    if (labelAsCategory === "Child" && parentCategory) {
      const parent = categories.find(
        (c) => String(c.id) === String(parentCategory),
      );
      orders = (parent?.childList || []).map((c) => Number(c.orderBy) || 0);
    }

    const maxOrder = orders.length ? Math.max(...orders) : 0;

    if (isEdit && editData) {
      const sorted = [...new Set(orders)].sort((a, b) => a - b);
      setOrderOptions(sorted);
      setOrderBy(editData.orderBy ?? sorted[0] ?? "");
    } else {
      const opts = [];
      for (let i = 1; i <= maxOrder; i++) opts.push(i);
      opts.push(maxOrder + 1);
      setOrderOptions(opts);
      setOrderBy(maxOrder + 1);
    }
  }, [labelAsCategory, parentCategory, categories, isEdit, editData]);

  // ------------------ IMAGE ------------------
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Only jpg, jpeg, png or bmp images are allowed.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast.error(`Image must be under ${MAX_IMAGE_MB} MB.`);
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setExistingImageName("");

    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const renderHelp = (text) => (
    <OverlayTrigger placement="right" overlay={<Tooltip>{text}</Tooltip>}>
      <span className="text-info ms-1" style={{ cursor: "pointer" }}>
        ℹ️
      </span>
    </OverlayTrigger>
  );

  // ------------------ PREFILL EDIT ------------------
  useEffect(() => {
    if (!isEdit || !editData) return;
    console.log("editData ::", editData);
    setLabelAsCategory(
      editData.categorySubCategory === "Parent" ? "Parent" : "Child",
    );
    setCategoryName(editData.categoryName || "");
    setCategoryNameHindi(editData.categoryNameHindi || "");
    setDescription(editData.description || "");
    setStatus(editData.isEnabled === "Active" ? "Active" : "Inactive");
    setMetaTitle(editData.metaTitle || "");
    setMetaKeywords(editData.metaKeywords || "");
    setMetaDescription(editData.metaDescription || "");
    setFeatureCategory(editData.isFeatured === 2 ? "Yes" : "No");
    setOrderBy(editData.orderBy ?? "");
    setHsnCode(editData.hsnCode || "");
    setSgst(editData.sgst || 0);
    setCgst(editData.cgst || 0);
    setIgst(editData.igst || 0);

    // if (editData.defaultImage) {
    //   setExistingImageName(editData.defaultImage);
    //   setImagePreview(
    //     `${process.env.REACT_APP_API_URL}/image/${editData.defaultImage}`,
    //   );
    // }
    if (editData.defaultImage) {
      setExistingImageName(editData.defaultImage);

      const img = editData.defaultImage;

      // Agar already full URL hai to direct use karo
      if (img.startsWith("http")) {
        setImagePreview(img);
      }
      // Agar relative path hai (/image/abc.jpg)
      else if (img.startsWith("/")) {
        setImagePreview(`${process.env.REACT_APP_API_URL}${img}`);
      }
      // Agar sirf filename hai
      else {
        setImagePreview(`${process.env.REACT_APP_API_URL}/image/${img}`);
      }
    }

    if (editData.categorySubCategory === "Child") {
      setParentCategory(editData.parentId || "");
      setSubCategoryName(editData.categoryName || "");
    }
  }, [isEdit, editData]);

  // ------------------ RESET ------------------
  const resetForm = () => {
    setLabelAsCategory("");
    setCategoryName("");
    setCategoryNameHindi("");
    setParentCategory("");
    setSubCategoryName("");
    setDescription("");
    setStatus("");
    setMetaTitle("");
    setMetaKeywords("");
    setMetaDescription("");
    setFeatureCategory("");
    setImageFile(null);
    setImagePreview("");
    setExistingImageName("");
    setOrderBy("");
    setHsnCode("");
    setSgst("0");
    setCgst("0");
    setIgst("0");
    setOrderOptions([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const validateHSNCode = (hsn) => /^\d{4,8}$/.test(hsn);
  const validatecategoryNameHindi = (name) =>
    /^[\u0900-\u097F\s.,()-]*$/.test(name);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !labelAsCategory ||
      !categoryNameHindi.trim() ||
      !description.trim() ||
      !status ||
      !metaDescription.trim() ||
      !featureCategory ||
      !orderBy ||
      !hsnCode
    ) {
      setErrorMessage("Please fill all required fields.");
      toast.error("Please fill all required fields.");
      return;
    }

    if (!validateHSNCode(hsnCode)) {
      setErrorMessage("Please enter a valid HSN Code .");
      toast.error("Please enter a valid HSN Code.");
      return;
    }
    if (!validatecategoryNameHindi(categoryNameHindi)) {
      setErrorMessage("Please enter CategoryNameHindi in hindi language .");
      toast.error("Please enter CategoryNameHindi in hindi language .");
      return;
    }

    const enName = (
      labelAsCategory === "Parent" ? categoryName : subCategoryName
    ).trim();

    if (!isEdit && labelAsCategory === "Child" && !parentCategory) {
      setErrorMessage("Please select a Parent Category.");
      toast.error("Please select a Parent Category.");
      return;
    }

    if (!NAME_REGEX.test(enName)) {
      const msg =
        "Category name must be 3–50 characters (letters, numbers, spaces, . , - ' ( ) & /).";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    if (Number(sgst) > MAX_TAX) {
      toast.error(`SGST cannot exceed ${MAX_TAX}%.`);
      return;
    }

    const result = await Swal.fire({
      title: "Confirm",
      text: isEdit
        ? "Are you sure you want to update this category?"
        : "Are you sure you want to add this category?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) return;

    setLoadingSubmit(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const formData = new FormData();
      const finalSgst = parseFloat(sgst) >= 0 ? parseFloat(sgst) : 0;
      const finalCgst = parseFloat(cgst) >= 0 ? parseFloat(cgst) : 0;
      const finalIgst = finalSgst + finalCgst;

      formData.append("type", labelAsCategory === "Parent" ? 0 : 1);
      formData.append(
        "parentId",
        labelAsCategory === "Parent" ? 0 : parentCategory,
      );
      formData.append(
        "categoryName",
        labelAsCategory === "Parent" ? categoryName : subCategoryName,
      );
      formData.append("categoryNameHindi", categoryNameHindi);
      formData.append("description", description);
      formData.append("isEnabled", status);
      formData.append("metaTitle", metaTitle || "");
      formData.append("metaKeywords", metaKeywords || "");
      formData.append("metaDescription", metaDescription);
      formData.append("isFeatured", featureCategory === "Yes" ? 2 : 3);
      formData.append("orderBy", orderBy);
      formData.append("hsnCode", hsnCode);
      formData.append("sgst", finalSgst);
      formData.append("cgst", finalCgst);
      formData.append("igst", finalIgst);

      if (isEdit) formData.append("id", editData.id);
      if (imageFile) formData.append("img1", imageFile);
      else if (existingImageName)
        formData.append("existingImage", existingImageName);

      if (isEdit) {
        const data = await dispatch(updateCategory(formData)).unwrap();
        if (data?.errorMessage) {
          setErrorMessage(data.errorMessage);
          toast.error(data.errorMessage);
          return;
        }
        setSuccessMessage(
          data?.successMessage || "Category updated successfully!",
        );
        toast.success(data?.successMessage || "Category updated successfully!");
      } else {
        const data = await dispatch(saveCategory(formData)).unwrap();
        if (data?.errorMessage) {
          setErrorMessage(data.errorMessage);
          toast.error(data.errorMessage);
          return;
        }
        setSuccessMessage(
          data?.successMessage || "Category added successfully!",
        );
        toast.success(data?.successMessage || "Category added successfully!");
      }

      setTimeout(() => navigate("/admin/manageCategory"), 1500);
    } catch (err) {
      console.error(err);
      const msg =
        err?.errorMessage ||
        (typeof err === "string" ? err : null) ||
        "Something went wrong!";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoadingSubmit(false);
    }
  };

  const handleCancel = async () => {
    const res = await Swal.fire({
      title: "Confirm",
      text: "Are you sure you want to cancel? Unsaved data will be lost.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Stay",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (res.isConfirmed) navigate("/admin/manageCategory");
  };
  const handleTaxInput = (value, setter) => {
    // Allow empty while typing
    if (value === "") {
      setter("");
      return;
    }

    const num = parseFloat(value);

    //  Prevent negative, invalid and above-limit numbers
    if (!isNaN(num) && num >= 0 && num <= MAX_TAX) {
      setter(num);
    }
  };
  return (
    <>
      <SectionHeader title={isEdit ? "Edit Category" : "Add Category"} />

      {/* BACK */}
      <div className="d-flex justify-content-end mb-3">
        <Button
          variant="secondary"
          onClick={handleBack}
          style={{
            backgroundColor: "#d63384",
            borderColor: "#d63384",
            color: "#fff",
          }}
        >
          ← Back
        </Button>
      </div>

      {successMessage && <Alert variant="success">{successMessage}</Alert>}
      {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}

      <Form onSubmit={handleSubmit}>
        <Card className="mb-4 shadow-sm">
          <Card.Body>
            {/* CATEGORY TYPE */}
            <Row className="mb-3">
              <Col>
                <Form.Group>
                  <Form.Label>
                    Label as Category <span className="text-danger">*</span>
                    {renderHelp("Select Parent or Child")}
                  </Form.Label>
                  <div>
                    {["Parent", "Child"].map((type) => (
                      <Form.Check
                        key={type}
                        inline
                        type="radio"
                        label={type}
                        value={type}
                        checked={labelAsCategory === type}
                        disabled={
                          isEdit &&
                          ((labelAsCategory === "Parent" && type === "Child") ||
                            (labelAsCategory === "Child" && type === "Parent"))
                        }
                        onChange={(e) => setLabelAsCategory(e.target.value)}
                      />
                    ))}
                  </div>
                </Form.Group>
              </Col>
            </Row>

            {/* PARENT / CHILD */}
            {labelAsCategory && (
              <Row className="mb-3">
                {labelAsCategory === "Child" && (
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Parent Category <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        value={parentCategory}
                        onChange={(e) => setParentCategory(e.target.value)}
                      >
                        <option value="">Select Parent Category</option>
                        {parentCategories?.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.categoryName}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                )}
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      {labelAsCategory === "Parent"
                        ? "Category Name "
                        : "Sub Category Name "}
                      <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={
                        labelAsCategory === "Parent"
                          ? categoryName
                          : subCategoryName
                      }
                      maxLength={MAX.name}
                      onChange={(e) =>
                        labelAsCategory === "Parent"
                          ? setCategoryName(e.target.value)
                          : setSubCategoryName(e.target.value)
                      }
                    />
                  </Form.Group>
                </Col>

                {labelAsCategory === "Parent" ? (
                  <Col
                    md={6}
                    className={labelAsCategory === "Child" ? "mt-3" : ""}
                  >
                    <Form.Group>
                      <Form.Label>
                        Category Name (Hindi){" "}
                        <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        value={categoryNameHindi}
                        maxLength={MAX.name}
                        onChange={(e) => setCategoryNameHindi(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                ) : (
                  <Col
                    md={6}
                    className={labelAsCategory === "Child" ? "mt-3" : ""}
                  >
                    <Form.Group>
                      <Form.Label>
                        Sub Category Name (Hindi){" "}
                        <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        value={categoryNameHindi}
                        maxLength={MAX.name}
                        onChange={(e) => setCategoryNameHindi(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                )}
              </Row>
            )}

            {/* STATUS & FEATURE */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Status <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="">Select Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Feature Category? <span className="text-danger">*</span>
                  </Form.Label>
                  <div>
                    {["Yes", "No"].map((val) => (
                      <Form.Check
                        key={val}
                        inline
                        type="radio"
                        label={val}
                        value={val}
                        checked={featureCategory === val}
                        onChange={(e) => setFeatureCategory(e.target.value)}
                      />
                    ))}
                  </div>
                </Form.Group>
              </Col>
            </Row>

            {/* ORDER + HSN */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Order By <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={orderBy}
                    onChange={(e) => {
                      setOrderBy(e.target.value);
                    }}
                  >
                    <option value="">Select Order</option>
                    {orderOptions.map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    HSN Code <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    maxLength={8}
                    value={hsnCode}
                    disabled={labelAsCategory === "Child"}
                    onChange={(e) => setHsnCode(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>

            {/* GST */}
            <Row className="mb-3">
              {/* SGST */}
              <Col md={4}>
                <Form.Group>
                  <Form.Label>SGST (%)</Form.Label>
                  {/* <Form.Control
        type="number"
        min="0"
        step="0.01"
        value={sgst}
        disabled={labelAsCategory === "Child"}
        onChange={(e) => {
          const value = e.target.value;
          handleNumericInput(value, setSgst);

          // 👇 Automatically set CGST same as SGST
          if (value !== "") {
            setCgst(parseFloat(value));
          } else {
            setCgst("");
          }
        }}
      /> */}

                  <Form.Control
                    type="number"
                    min="0"
                    step="0.01"
                    value={sgst}
                    disabled={labelAsCategory === "Child"}
                    max={MAX_TAX}
                    onChange={(e) => {
                      const value = e.target.value;

                      // ignore values above the limit (SGST stays unchanged, so CGST must too)
                      if (value !== "" && parseFloat(value) > MAX_TAX) return;

                      handleTaxInput(value, setSgst);

                      // Auto set CGST equal to SGST
                      if (value !== "" && parseFloat(value) >= 0) {
                        setCgst(parseFloat(value));
                      } else {
                        setCgst("");
                      }
                    }}
                  />
                </Form.Group>
              </Col>

              {/* CGST (READ ONLY) */}
              <Col md={4}>
                <Form.Group>
                  <Form.Label>CGST (%)</Form.Label>
                  <Form.Control
                    type="number"
                    value={cgst}
                    disabled
                    readOnly // ✅ read only
                  />
                </Form.Group>
              </Col>

              {/* IGST */}
              <Col md={4}>
                <Form.Group>
                  <Form.Label>IGST (%)</Form.Label>
                  <Form.Control type="number" disabled value={igst} />
                </Form.Group>
              </Col>
            </Row>

            {/* DESCRIPTION */}
            <Row className="mb-3">
              <Col>
                <Form.Group>
                  <Form.Label>
                    Description <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={5}
                    value={description}
                    maxLength={MAX.description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>

            {/* IMAGE */}
            <Row className="mb-3 align-items-center">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Upload / Change Image</Form.Label>
                  <Form.Control
                    type="file"
                    accept=".jpg,.jpeg,.png,.bmp"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                  />
                  <small className="text-muted">
                    {imageFile?.name || existingImageName || "No file chosen"}
                  </small>
                </Form.Group>
              </Col>

              {imagePreview && (
                <Col md={6}>
                  <div style={{ position: "relative" }}>
                    <img
                      src={imagePreview}
                      alt="Preview"
                      style={{
                        width: 250,
                        height: 250,
                        borderRadius: 8,
                        objectFit: "cover",
                        border: "1px solid #ccc",
                      }}
                    />
                  </div>
                </Col>
              )}
            </Row>

            {/* SEO */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Meta Title</Form.Label>
                  <Form.Control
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
                  />
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* ACTIONS */}
        <div className="d-flex gap-2 mb-5">
          <Button type="submit" className="btn-pink" disabled={loadingSubmit}>
            {loadingSubmit ? (
              <Spinner animation="border" size="sm" />
            ) : isEdit ? (
              "Update Category"
            ) : (
              "Add Category"
            )}
          </Button>

          <Button type="button" variant="secondary" onClick={resetForm}>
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

export default AddProductCategory;
