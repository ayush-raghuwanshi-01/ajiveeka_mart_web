import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../../services/api";
import { unwrapApiResponse } from "../../../utils/apiResponse";
import { validateImageFile, AMOUNT_2DP_REGEX } from "../../../utils/validationConstants";
import Swal from "sweetalert2";
const API_BASE_URL = process.env.REACT_APP_API_URL || "";


// const api = axios.create({
//   baseURL: API_BASE_URL,
//   withCredentials: true,
// });

const FALLBACK_IMAGE = `${API_BASE_URL}/images/no-image-available.png`;

// Image keys for file uploads (matches backend MultipartFile names)
const UPLOAD_IMAGE_KEYS = ["img1", "img2", "img3", "img4", "img5"];
// Image keys for image paths from backend response
const IMAGE_PATH_KEYS = ["imgStr1", "imgStr2", "imgStr3", "imgStr4", "imgStr5"];

const EditProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [product, setProduct] = useState(null);
  const [units, setUnits] = useState([]);

  const [previewImages, setPreviewImages] = useState({});

  // Hold new files selected by user
  const [newImages, setNewImages] = useState({});
  // Track which images user wants to replace (true = replace, false = keep existing)
  const [replaceImage, setReplaceImage] = useState({});

  const errorHandledImages = useRef(new Set());

  /* ========== Cleanup preview URLs ========== */
  useEffect(() => {
    return () => {
      Object.values(previewImages).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewImages]);

  /* ========== Fetch product and units ========== */
  useEffect(() => {
    setLoading(true);

    Promise.all([
      api.get(`/department/fetchProductMappingListForEdit/${id}`),
      api.get(`/department/fetchUnits`),
    ])
      .then(([productRes, unitRes]) => {
        const data = unwrapApiResponse(productRes.data) || {};
        // console.log
        IMAGE_PATH_KEYS.forEach((key) => {
          if (!data[key] || data[key] === "null") data[key] = null;
        });

        setProduct({
          id,
          productDescription: data.productDescription || "",
          productMetaTag: data.productMetaTag || "",
          productMRP: data.productMRP || "",
          productMSP: data.productMSP || "",
          productKeyWords: data.productKeyWords || "",
          availableQuantity: data.availableQuantity || "",
          unitId: data.unitId || "",
          mobileNo: data.notificationMobileNo || "",

          imgStr1: data.imgStr1,
          imgStr2: data.imgStr2,
          imgStr3: data.imgStr3,
          imgStr4: data.imgStr4,
          imgStr5: data.imgStr5,
        });

        const units = unwrapApiResponse(unitRes.data);
        setUnits(Array.isArray(units) ? units : []);

        // Initialize replaceImage flags as false (keep existing)
        const repFlags = {};
        IMAGE_PATH_KEYS.forEach((k) => {
          repFlags[k] = false;
        });
        setReplaceImage(repFlags);
      })
      .catch(() => alert("Failed to load product"))
      .finally(() => setLoading(false));
  }, [id]);

  /* ========== Handle input changes ========== */
  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "availableQuantity") {
      // Remove trailing .0 if any
      let newValue = value;
      if (newValue.includes(".")) {
        const parts = newValue.split(".");
        if (parts.length === 2 && parts[1] === "0") {
          newValue = parts[0];
        }
      }
      setProduct((prev) => ({ ...prev, [name]: newValue }));
    } else if (name === "mobileNo") {
      const numericValue = value.replace(/\D/g, "").slice(0, 10);
      setProduct((prev) => ({ ...prev, [name]: numericValue }));
    } else {
      setProduct((prev) => ({ ...prev, [name]: value }));
    }
  };

  /* ========== Format quantity display ========== */
  const formatQuantityForUI = (value) => {
    if (!value) return "";
    if (typeof value === "number") {
      if (Number.isInteger(value)) return value.toString();
      return value.toFixed(2);
    }
    if (typeof value === "string" && value.includes(".")) {
      const [intPart, decPart] = value.split(".");
      if (decPart === "0") return intPart;
    }
    return value;
  };

  /* ========== Handle file input changes ========== */
  const handleFileChange = (imagePathKey, file) => {
    if (!file) return;

    const err = validateImageFile(file);
    if (err) {
      Swal.fire({ icon: "error", title: "Invalid image", text: err });
      return;
    }

    setNewImages((prev) => ({
      ...prev,
      [imagePathKey]: file,
    }));

    setReplaceImage((prev) => ({
      ...prev,
      [imagePathKey]: true,
    }));

    const previewUrl = URL.createObjectURL(file);

    setPreviewImages((prev) => ({
      ...prev,
      [imagePathKey]: previewUrl,
    }));
  };

  /* ========== Submit form ========== */
  const handleSubmit = async(e) => {
    e.preventDefault();

    if (!product.productMRP || !product.unitId) {
  await Swal.fire({
    icon: "warning",
    title: "Missing Fields",
    text: "Actual Price and Unit are mandatory ",
    confirmButtonColor: "#ff4081",
  });
  return;
}
    if (
      !AMOUNT_2DP_REGEX.test(String(product.productMRP).trim()) ||
      !(Number(product.productMRP) > 0)
    ) {
      await Swal.fire({
        icon: "warning",
        title: "Invalid MRP",
        text: "Actual Price must be a number greater than 0 (max 2 decimals).",
        confirmButtonColor: "#ff4081",
      });
      return;
    }

    // if (product.mobileNo && product.mobileNo.length !== 10) {
    //   alert("Seller Mobile No should be exactly 10 digits");
    //   return;
    // }


    const confirmMessage = "Are you sure you want to submit?";

    const result =await  Swal.fire({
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
    
    
    const formData = new FormData();

    Object.keys(product).forEach((key) => {
      if (!IMAGE_PATH_KEYS.includes(key)) {
        formData.append(key, product[key] === null ? "" : product[key]);
      }
    });

    IMAGE_PATH_KEYS.forEach((imagePathKey, idx) => {
      const uploadKey = UPLOAD_IMAGE_KEYS[idx];
      if (replaceImage[imagePathKey] && newImages[imagePathKey]) {
        formData.append(uploadKey, newImages[imagePathKey]);
      } else {
        formData.append(`${imagePathKey}Keep`, "true");
      }
    });

 setSaving(true);

try {
  const res = await api.post(
    `/department/submitEditProductMapping`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );

  const { normalizeMutationResponse } = await import("../../../utils/apiResponse");
  const result = normalizeMutationResponse(res.data);
  if (result.ok) {
    await Swal.fire({
      icon: "success",
      title: "Success",
      text: result.message,
      confirmButtonColor: "#ff4081",
    });

    navigate("/admin/shgProductMappingList");
  } else {
    await Swal.fire({
      icon: "error",
      title: "Update Failed",
      text: result.message || "Something went wrong",
      confirmButtonColor: "#ff4081",
    });
  }
} catch (error) {
  await Swal.fire({
    icon: "error",
    title: "Server Error",
    text: "Please try again later",
    confirmButtonColor: "#ff4081",
  });
} finally {
  setSaving(false);
}};


  /* ========== Render image preview blocks ========== */
  // const renderImageBlock = (imagePathKey, idx) => {
  //   const preview = previewImages[imagePathKey];
  //   const existingPath = product[imagePathKey];

  //   const src = preview
  //     ? preview // NEW IMAGE PREVIEW
  //     : existingPath
  //     ? existingPath.startsWith("http")
  //       ? existingPath
  //       : `${API_BASE_URL}${existingPath}`
  //     : FALLBACK_IMAGE;

  //   return (
  //     <div
  //       key={imagePathKey}
  //       className="me-3 mb-3 p-2 border rounded shadow-sm text-center"
  //       style={{ width: 140 }}
  //     >
  //       <img
  //         src={src}
  //         alt="product"
  //         className="img-thumbnail"
  //         style={{
  //           width: 120,
  //           height: 120,
  //           objectFit: "cover",
  //           marginBottom: 8,
  //           cursor: "pointer",
  //           transition: "transform 0.2s ease-in-out",
  //         }}
  //         onError={(e) => {
  //           if (!errorHandledImages.current.has(idx)) {
  //             errorHandledImages.current.add(idx);
  //             e.target.src = FALLBACK_IMAGE;
  //           }
  //         }}
  //         onClick={() => {
  //           // Optional: open image in new tab on click
  //           window.open(src, "_blank");
  //         }}
  //         onMouseOver={(e) => (e.currentTarget.style.transform = "scale(1.05)")}
  //         onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
  //       />

  //       <input
  //         type="file"
  //         className="form-control form-control-sm"
  //         accept="image/jpeg,image/png,image/webp,image/bmp"
  //         onChange={(e) => handleFileChange(imagePathKey, e.target.files[0])}
  //         aria-label={`Upload image for ${imagePathKey}`}
  //       />

  //       {product[imagePathKey] && !replaceImage[imagePathKey] && (
  //         <small className="text-muted d-block mt-1">Keeping existing</small>
  //       )}

  //       {replaceImage[imagePathKey] && (
  //         <small className="text-success d-block mt-1">New image selected</small>
  //       )}
  //     </div>
  //   );
  // };
  const renderImageBlock = (imagePathKey, idx) => {
  const preview = previewImages[imagePathKey];
  const existingPath = product[imagePathKey];

  let src = null;

  if (preview) {
    src = preview; // NEW IMAGE
  } else if (existingPath) {
    src = existingPath.startsWith("http")
      ? existingPath
      : `${API_BASE_URL}${existingPath}`;
  }

  return (
    <div
      key={imagePathKey}
      className="me-3 mb-3 p-2 border rounded shadow-sm text-center"
      style={{ width: 140 }}
    >
      {/* ✅ IMAGE ONLY IF EXISTS */}
      {src ? (
        <img
          src={src}
          alt="product"
          className="img-thumbnail"
          style={{
            width: 120,
            height: 120,
            objectFit: "cover",
            marginBottom: 8,
            cursor: "pointer",
          }}
          onError={(e) => {
            if (!errorHandledImages.current.has(idx)) {
              errorHandledImages.current.add(idx);
              e.target.src = FALLBACK_IMAGE; // only error case
            }
          }}
          onClick={() => window.open(src, "_blank")}
        />
      ) : (
        <div
          style={{
            width: 120,
            height: 120,
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1px dashed #ccc",
            fontSize: 12,
            color: "#999",
          }}
        >
          No Image
        </div>
      )}

      <input
        type="file"
        className="form-control form-control-sm"
        accept="image/jpeg,image/png,image/webp,image/bmp"
        onChange={(e) => handleFileChange(imagePathKey, e.target.files[0])}
      />

      {/* ✅ Only show when existing image */}
      {existingPath && !replaceImage[imagePathKey] && (
        <small className="text-muted d-block mt-1">Keeping existing</small>
      )}

      {replaceImage[imagePathKey] && (
        <small className="text-success d-block mt-1">New image selected</small>
      )}
    </div>
  );
};

  if (loading)
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: 200 }}>
        <div className="spinner-border text-primary" role="status" aria-label="Loading...">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );

  if (!product) return <p>No data found</p>;

  return (
    <div className="container my-4">
      <h4 className="mb-4 text-primary fw-bold">Edit Product</h4>

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-3">
          <div className="col-md-6">
            <label htmlFor="productDescription" className="form-label fw-semibold">
              Product Description
            </label>
            <textarea
              id="productDescription"
              name="productDescription"
              className="form-control"
              value={product.productDescription}
              onChange={handleChange}
              rows={3}
              placeholder="Enter product description"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="productMetaTag" className="form-label fw-semibold">
              Product Meta Tag
            </label>
            <input
              id="productMetaTag"
              name="productMetaTag"
              className="form-control"
              value={product.productMetaTag}
              onChange={handleChange}
              placeholder="Enter meta tag"
            />
          </div>

          <div className="col-md-4">
            <label htmlFor="productMRP" className="form-label fw-semibold">
              Actual Price <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              id="productMRP"
              name="productMRP"
              className="form-control"
              value={product.productMRP}
              onChange={handleChange}
              required
              placeholder="Enter MRP"
              min="0"
              step="0.01"
            />
          </div>

          {/* <div className="col-md-4">
            <label htmlFor="productMSP" className="form-label fw-semibold">
              Product MSP <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              id="productMSP"
              name="productMSP"
              className="form-control"
              value={product.productMSP}
              onChange={handleChange}
              required
              placeholder="Enter MSP"
              min="0"
              step="0.01"
            />
          </div> */}

          <div className="col-md-4">
            <label htmlFor="unitId" className="form-label fw-semibold">
              Select Unit <span className="text-danger">*</span>
            </label>
            <select
              id="unitId"
              name="unitId"
              className="form-select"
              value={product.unitId}
              onChange={handleChange}
              required
            >
              <option value="">-- Select Unit --</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-6">
            <label htmlFor="productKeyWords" className="form-label fw-semibold">
              Product Keywords
            </label>
            <input
              id="productKeyWords"
              name="productKeyWords"
              className="form-control"
              value={product.productKeyWords}
              onChange={handleChange}
              placeholder="Comma separated keywords"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="availableQuantity" className="form-label fw-semibold">
              Available Quantity
            </label>
            <input
              id="availableQuantity"
              name="availableQuantity"
              className="form-control"
              value={formatQuantityForUI(product.availableQuantity)}
              onChange={handleChange}
              placeholder="Enter available quantity"
            />
          </div>

          {/* <div className="col-md-6">
            <label htmlFor="mobileNo" className="form-label fw-semibold">
              Seller Mobile No
            </label>
            <input
              id="mobileNo"
              name="mobileNo"
              className="form-control"
              value={product.mobileNo}
              onChange={handleChange}
              placeholder="10 digit mobile number"
              maxLength={10}
              inputMode="numeric"
              pattern="\d{10}"
            />
          </div> */}

          <div className="col-12">
            <label className="form-label fw-semibold mb-2">Product Images</label>
            <div className="d-flex flex-wrap">{IMAGE_PATH_KEYS.map(renderImageBlock)}</div>
          </div>
        </div>

        <div className="mt-4 d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => navigate("/admin/shgProductMappingList")}
            disabled={saving}
          >
            Cancel
          </button>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                ></span>
                Saving...
              </>
            ) : (
              "Save"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProductPage;
