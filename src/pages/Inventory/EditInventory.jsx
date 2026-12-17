import React, { useEffect, useMemo, useState, useContext } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  InputGroup,
  Spinner,
} from "react-bootstrap";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { getCategories } from "../../services/categoryService";
import api from "../../services/api";
import { httpGet } from "../../services/inventoryService";
import Swal from "sweetalert2";
import { round2 } from "../../utils/priceUtils";
import { toast } from "react-toastify";
import {
  validateImageFile,
  AMOUNT_2DP_REGEX,
  QUANTITY_2DP_REGEX,
  MAX_MONEY_AMOUNT,
  MAX_SALE_PRICE,
  MAX_INVENTORY_QTY,
  isMoneyWithinDbLimit,
} from "../../utils/validationConstants";
const pink = { borderColor: "#d63384" };
const API_BASE = process.env.REACT_APP_API_URL;
const MAX_PACKAGE_DIM = 99999;
const MAX_PACKAGE_WEIGHT = 99999;
const MAX_BATCH_LEN = 50;
const BATCH_NO_REGEX = /^[A-Za-z0-9\-_\/]*$/;
const isNum = (v) =>
  v !== "" && v !== null && v !== undefined && !isNaN(Number(v));

const DIMENSION_UNITS = [
  { value: "CM", label: "Centimeter (CM)" },
  { value: "M", label: "Meter (M)" },
];
const WEIGHT_UNITS = [
  { value: "G", label: "Gram (G)" },
  { value: "KG", label: "Kilo Gram (KG)" },
];



const num = (v) =>
  v === "" || v === null || v === undefined ? null : Number(v);

export default function EditInventory() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { demography } = useContext(AuthContext);
  const ro = true;
  const pmsId = state?.pmsId;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Error state
  const [gstError, setGstError] = useState("");
  const [errs, setErrs] = useState({});


  /* ---------------- IMAGE STATE ---------------- */
  const [images, setImages] = useState([null, null, null, null, null]);
  const [replaceImage, setReplaceImage] = useState([false, false, false, false, false]);
  const [originalImages, setOriginalImages] = useState([null, null, null, null, null]);

  const [originalValues, setOriginalValues] = useState({});

  /* ---------------- FORM MODEL ---------------- */
  const [model, setModel] = useState({
    warehouseId: "",
    categoryId: "",
    subCategoryId: "",
    productMasterId: "",
    productMappingId: "",
    supplierId: "",
    supplierEntityType: "3",
    uomId: "",
    batchNo: "",
    hsnCode: "",
    gstSgstPercent: "",
    gstCgstPercent: "",
    gstIgstPercent: "",
    mrp: "",
    msp: "",
    salePrice: "",
    discountPercent: "",
    quantityAvailable: "",
    quantityReserved: "",
    discountedMSP: "",
    packageLength: "",
    packageWidth: "",
    packageHeight: "",
    packageWeight: "",
    dimensionUnit: "CM",
    weightUnit: "KG",
  });

  const setField = (k, v) => setModel((m) => ({ ...m, [k]: v }));

  /** Live discount % — only 0–100 (inclusive); error shows as soon as value is out of range */
  const handleDiscountChange = (raw) => {
    const value = raw === "" || raw === null || raw === undefined ? "" : String(raw);
    setField("discountPercent", value);

    if (value.trim() === "" || value === "-" || value === "." || value.endsWith(".")) {
      setErrs((prev) => {
        if (!prev.discountPercent) return prev;
        const next = { ...prev };
        delete next.discountPercent;
        return next;
      });
      return;
    }

    if (!/^\d*\.?\d*$/.test(value)) {
      setErrs((prev) => ({
        ...prev,
        discountPercent: "Discount must be a number between 0 and 100.",
      }));
      return;
    }

    const numVal = Number(value);
    if (Number.isNaN(numVal) || numVal < 0 || numVal > 100) {
      setErrs((prev) => ({
        ...prev,
        discountPercent: "Discount must be between 0 and 100.",
      }));
      return;
    }

    if (!AMOUNT_2DP_REGEX.test(value.trim())) {
      setErrs((prev) => ({
        ...prev,
        discountPercent: "Discount may have at most 2 decimal places.",
      }));
      return;
    }

    setErrs((prev) => {
      if (!prev.discountPercent) return prev;
      const next = { ...prev };
      delete next.discountPercent;
      return next;
    });
  };

  const priceBreakup = useMemo(() => {
    const mrp = Number(model.mrp);
    const discountPercent = Number(model.discountPercent);
    const sgst = Number(model.gstSgstPercent);
    const cgst = Number(model.gstCgstPercent);
    const igst = Number(model.gstIgstPercent);

    if (isNaN(mrp) || mrp <= 0) {
      return {
        discountAmount: 0,
        basePrice: 0,
        sgstAmount: 0,
        cgstAmount: 0,
        igstAmount: 0,
        totalGstAmount: 0,
        salePrice: 0,
      };
    }

    // 1️⃣ GST on MRP
    const sgstAmount = sgst ? round2((mrp * sgst) / 100) : 0;
    const cgstAmount = cgst ? round2((mrp * cgst) / 100) : 0;
    const igstAmount = igst ? round2((mrp * igst) / 100) : 0;

    const totalGstAmount = round2(sgstAmount + cgstAmount);

    // 2️⃣ MRP + GST
    const priceWithGst = round2(mrp + totalGstAmount);

    // 3️⃣ Discount on (MRP + GST)
    const discountAmount = discountPercent
      ? round2((priceWithGst * discountPercent) / 100)
      : 0;

    // 4️⃣ Final Sale Price
    const salePrice = round2(priceWithGst - discountAmount);

    return {
      discountAmount,
      basePrice: priceWithGst, // renamed meaning: MRP + GST
      sgstAmount,
      cgstAmount,
      igstAmount,
      totalGstAmount,
      salePrice,
    };
  }, [
    model.mrp,
    model.discountPercent,
    model.gstSgstPercent,
    model.gstCgstPercent,
    model.gstIgstPercent,
  ]);


  useEffect(() => {
    setModel((m) => ({
      ...m,
      salePrice: priceBreakup.salePrice,
      discountedMSP: round2(priceBreakup.basePrice - priceBreakup.discountAmount),// ya as per logic
    }));
  }, [priceBreakup.salePrice, priceBreakup.discountAmount]);


  /* ---------------- LOAD INVENTORY DATA ---------------- */
  useEffect(() => {
    if (!pmsId) return;

    const loadInventory = async () => {
      try {
        setLoading(true);

        const raw = await httpGet(`/api/inventory/by-pms-id/${pmsId}`);
        const { unwrapApiResponse } = await import("../../utils/apiResponse");
        const res = unwrapApiResponse(raw) || {};

        setModel({
          warehouseId: String(res.warehouseId || ""),
          categoryId: String(res.categoryId || ""),
          subCategoryId: res.subCategoryId ? String(res.subCategoryId) : "",
          productMasterId: String(res.productMasterId || ""),
          productMappingId: String(res.productMappingId || ""),
          supplierId: res.supplierId || "",
          supplierEntityType: res.supplierEntityType || "3",
          uomId: res.uomId ? String(res.uomId) : "",
          batchNo: res.batchNo || "",
          hsnCode: res.hsnCode || "",
          gstSgstPercent: res.gstSgstPercent ?? "",
          gstCgstPercent: res.gstCgstPercent ?? "",
          gstIgstPercent: res.gstIgstPercent ?? "",
          mrp: res.mrp ?? "",
          msp: res.msp ?? "",
          salePrice: res.salePrice ?? "",
          discountPercent: res.discountPercent ?? "",
          quantityAvailable: res.quantityAvailable ?? "",
          quantityReserved: res.quantityReserved ?? "",

          packageLength: res.packageLength ?? "",
          packageWidth: res.packageWidth ?? "",
          packageHeight: res.packageHeight ?? "",
          packageWeight: res.packageWeight ?? "",
          dimensionUnit: res.dimensionUnit || "CM",
          weightUnit: res.weightUnit || "KG",

          // Added name fields
          categoryName: res.categoryName || "NA",
          subCategoryName: res.subCategoryName || "NA",
          productName: res.productName || "NA",
          supplierName: res.supplierName || "NA",
          unitName: res.unitName || "NA",
          wareHouseName: res.wareHouseName || "NA",
          discountedMSP: res.discountedMSP ?? "NA",
        });




        // const imgs = [res.imageUrl1, res.imageUrl2, res.imageUrl3, res.imageUrl4, res.imageUrl5]
        //   .map((u) =>
        //     u ? { file: null, preview: u.startsWith("http") ? u : API_BASE + u } : null
        //   );

        const imgs = [
          res.imageUrl1,
          res.imageUrl2,
          res.imageUrl3,
          res.imageUrl4,
          res.imageUrl5,
        ].map((u) =>
          u
            ? {
              file: null,
              preview: (u.startsWith("http") ? u : API_BASE + u) + "?t=" + Date.now(),
            }
            : null
        );

        setOriginalValues({
          mrp: res.mrp ?? "",
          quantityAvailable: res.quantityAvailable ?? "",
          discountPercent: res.discountPercent ?? "",
        });

        setImages(imgs);
        setOriginalImages(imgs);
      } catch (e) {
        alert("Failed to load inventory");
      } finally {
        setLoading(false);
      }
    };


    loadInventory();
  }, [pmsId]);

  // Auto-calculate IGST when form loads OR when SGST/CGST changes
  useEffect(() => {
    const sgst = Number(model.gstSgstPercent || 0);
    const cgst = Number(model.gstCgstPercent || 0);

    if (sgst > 0 && cgst > 0) {
      const igst = sgst + cgst;

      // avoid infinite loop
      if (Number(model.gstIgstPercent) !== igst) {
        setModel((m) => ({
          ...m,
          gstIgstPercent: igst,
        }));
      }
    }
  }, [model.gstSgstPercent, model.gstCgstPercent]);

  //Handle GST Changes

  const handleGSTChange = (type, value) => {
    const v = Number(value);

    if (isNaN(v)) return;

    let sgst = Number(model.gstSgstPercent || 0);
    let cgst = Number(model.gstCgstPercent || 0);

    if (type === "sgst") {
      sgst = v;
      cgst = v; // auto copy
    }

    if (type === "cgst") {
      cgst = v;
      sgst = v;
    }

    const igst = sgst + cgst;

    setModel((m) => ({
      ...m,
      gstSgstPercent: sgst,
      gstCgstPercent: cgst,
      gstIgstPercent: igst,
    }));

    // validation
    if (sgst <= 0 || cgst <= 0 || igst <= 0) {
      setGstError("GST values cannot be 0 or empty");
    } else {
      setGstError("");
    }
  };


  /* ---------------- IMAGE HANDLERS ---------------- */
  // const handleImageUpload = (e, index) => {
  //   const file = e.target.files[0];
  //   if (!file) return;

  //   const copy = [...images];
  //   copy[index] = { file, preview: URL.createObjectURL(file) };
  //   setImages(copy);
  // };
  const handleImageUpload = (e, index) => {
    const file = e.target.files?.[0];
    if (!file) {
      e.target.value = "";
      return;
    }

    const err = validateImageFile(file);
    if (err) {
      toast.error(err);
      e.target.value = "";
      return;
    }

    setImages((prev) => {
      const copy = [...prev];
      const old = copy[index];
      if (old?.preview && String(old.preview).startsWith("blob:")) {
        try {
          URL.revokeObjectURL(old.preview);
        } catch (_) {
          /* ignore */
        }
      }
      copy[index] = { file, preview: URL.createObjectURL(file) };
      return copy;
    });

    setReplaceImage((prev) => {
      const r = [...prev];
      r[index] = true;
      return r;
    });
    e.target.value = "";
  };


  // const toggleReplace = (index) => {
  //   const r = [...replaceImage];
  //   r[index] = !r[index];
  //   setReplaceImage(r);

  //   if (!r[index]) {
  //     setImages((prev) => {
  //       const c = [...prev];
  //       c[index] = originalImages[index];
  //       return c;
  //     });
  //   }
  // };

  const toggleReplace = (index) => {
    setReplaceImage((prev) => {
      const r = [...prev];
      r[index] = !r[index];
      return r;
    });

    setImages((prev) => {
      const c = [...prev];
      const old = c[index];

      // Replace ON → clear current (revoke blob if any)
      if (!replaceImage[index]) {
        if (old?.preview && String(old.preview).startsWith("blob:")) {
          try {
            URL.revokeObjectURL(old.preview);
          } catch (_) {
            /* ignore */
          }
        }
        c[index] = null;
      } else {
        c[index] = originalImages[index];
      }

      return c;
    });
  };

  const hasAnyImage = images.some((img) => img && (img.file || img.preview));

  const scrollToFirstError = (errors) => {
    const order = [
      "quantityAvailable",
      "batchNo",
      "hsnCode",
      "dimensionUnit",
      "packageLength",
      "packageWidth",
      "packageHeight",
      "weightUnit",
      "packageWeight",
      "gstSgstPercent",
      "mrp",
      "discountPercent",
      "images",
    ];
    const firstKey = order.find((k) => errors[k]) || Object.keys(errors)[0];
    if (!firstKey) return;
    requestAnimationFrame(() => {
      const el =
        document.querySelector(`[data-field="${firstKey}"]`) ||
        document.querySelector(".is-invalid") ||
        document.querySelector(".invalid-feedback.d-block");
      if (el?.scrollIntoView) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  };

  /* ---------------- SUBMIT UPDATE ---------------- */
  const validate = () => {
    const e = {};

    // 4 — Total Quantity (quantityAvailable)
    const qtyRaw = model.quantityAvailable;
    const qty = Number(qtyRaw);
    if (
      qtyRaw === "" ||
      qtyRaw === null ||
      qtyRaw === undefined ||
      isNaN(qty) ||
      !Number.isInteger(Number(qtyRaw))
    ) {
      e.quantityAvailable = "Total Quantity is required in whole number.";
    } else if (qty < 1) {
      e.quantityAvailable = "Total Quantity must be at least 1.";
    } else if (qty > MAX_INVENTORY_QTY) {
      e.quantityAvailable = `Total Quantity must be at most ${MAX_INVENTORY_QTY}.`;
    } else if (
      isNum(model.quantityReserved) &&
      qty < Number(model.quantityReserved)
    ) {
      // 9 — Available ≥ reserved
      e.quantityAvailable = `Total Quantity cannot be less than reserved (${model.quantityReserved}).`;
    }

    // 10 — HSN / Batch soft checks (read-only but still in payload)
    const batch = String(model.batchNo || "").trim();
    if (batch && batch !== "NA") {
      if (batch.length > MAX_BATCH_LEN) {
        e.batchNo = `Batch No. must be at most ${MAX_BATCH_LEN} characters.`;
      } else if (!BATCH_NO_REGEX.test(batch)) {
        e.batchNo =
          "Batch No. may only contain letters, numbers, hyphen, underscore or /.";
      }
    }
    const hsn = String(model.hsnCode || "").trim();
    if (hsn && hsn !== "NA" && !/^\d{4,8}$/.test(hsn)) {
      e.hsnCode = "HSN must be 4–8 digits.";
    }

    // 5 — Packaging
    const dimFields = [
      ["packageLength", "Length"],
      ["packageWidth", "Width"],
      ["packageHeight", "Height"],
    ];
    dimFields.forEach(([key, label]) => {
      const v = model[key];
      if (v === "" || v === null || v === undefined || isNaN(Number(v))) {
        e[key] = `${label} is required.`;
      } else if (Number(v) <= 0) {
        e[key] = `${label} must be greater than 0.`;
      } else if (!QUANTITY_2DP_REGEX.test(String(v).trim())) {
        e[key] = `${label} may have at most 2 decimal places.`;
      } else if (Number(v) > MAX_PACKAGE_DIM) {
        e[key] = `${label} must be at most ${MAX_PACKAGE_DIM}.`;
      }
    });
    if (!model.dimensionUnit) {
      e.dimensionUnit = "Please select a dimension unit (CM or Meter).";
    }
    const wt = model.packageWeight;
    if (wt === "" || wt === null || wt === undefined || isNaN(Number(wt))) {
      e.packageWeight = "Weight is required.";
    } else if (Number(wt) <= 0) {
      e.packageWeight = "Weight must be greater than 0.";
    } else if (!/^\d+(\.\d{1,3})?$/.test(String(wt).trim())) {
      e.packageWeight = "Weight may have at most 3 decimal places.";
    } else if (Number(wt) > MAX_PACKAGE_WEIGHT) {
      e.packageWeight = `Weight must be at most ${MAX_PACKAGE_WEIGHT}.`;
    }
    if (!model.weightUnit) {
      e.weightUnit = "Please select a weight unit (Gram or KG).";
    }

    // 6 — GST
    const sgstRaw = model.gstSgstPercent;
    const cgstRaw = model.gstCgstPercent;
    const igstRaw = model.gstIgstPercent;
    if (
      !isNum(sgstRaw) ||
      Number(sgstRaw) <= 0 ||
      !isNum(cgstRaw) ||
      Number(cgstRaw) <= 0 ||
      !isNum(igstRaw) ||
      Number(igstRaw) <= 0
    ) {
      e.gstSgstPercent =
        "GST rates cannot be zero or empty. Fix category/inventory GST data before updating.";
      setGstError(e.gstSgstPercent);
    } else {
      setGstError("");
    }

    // 1 — MRP
    const mrpRaw = model.mrp;
    if (mrpRaw === "" || mrpRaw === null || mrpRaw === undefined) {
      e.mrp = "MRP is required.";
    } else if (!isNum(mrpRaw) || !AMOUNT_2DP_REGEX.test(String(mrpRaw).trim())) {
      e.mrp = "MRP must be a number with at most 2 decimal places.";
    } else if (Number(mrpRaw) < 0.01) {
      e.mrp = "MRP must be at least 0.01.";
    } else if (!isMoneyWithinDbLimit(mrpRaw)) {
      e.mrp = `MRP must be at most ${MAX_MONEY_AMOUNT}.`;
    }

    // 2 — Discount (optional; 0–100)
    const discRaw = model.discountPercent;
    if (discRaw !== "" && discRaw !== null && discRaw !== undefined) {
      if (!isNum(discRaw)) {
        e.discountPercent = "Discount must be a number between 0 and 100.";
      } else {
        const disc = Number(discRaw);
        if (disc < 0 || disc > 100) {
          e.discountPercent = "Discount must be between 0 and 100.";
        } else if (!AMOUNT_2DP_REGEX.test(String(discRaw).trim())) {
          e.discountPercent = "Discount may have at most 2 decimal places.";
        }
      }
    }

    // 3 — Sale price < 0.01 → discount error
    const payable = Number(priceBreakup?.salePrice);
    if (
      !e.mrp &&
      !e.discountPercent &&
      !e.gstSgstPercent &&
      (isNaN(payable) || payable < 0.01)
    ) {
      e.discountPercent =
        "Sale price must be at least ₹0.01. Reduce discount or check MRP/GST.";
    }

    if (
      !e.mrp &&
      !e.discountPercent &&
      !e.gstSgstPercent &&
      Number.isFinite(payable) &&
      payable > MAX_SALE_PRICE
    ) {
      e.mrp = `Sale price cannot exceed ₹${MAX_SALE_PRICE.toLocaleString("en-IN")}. Reduce MRP or increase discount.`;
    }

    if (
      !e.mrp &&
      !e.discountPercent &&
      !e.gstSgstPercent &&
      (!isMoneyWithinDbLimit(priceBreakup?.salePrice) ||
        !isMoneyWithinDbLimit(priceBreakup?.discountAmount) ||
        !isMoneyWithinDbLimit(priceBreakup?.sgstAmount) ||
        !isMoneyWithinDbLimit(priceBreakup?.cgstAmount) ||
        !isMoneyWithinDbLimit(priceBreakup?.igstAmount) ||
        !isMoneyWithinDbLimit(priceBreakup?.totalGstAmount) ||
        !isMoneyWithinDbLimit(priceBreakup?.basePrice))
    ) {
      e.mrp =
        `Price amounts must be at most ₹${MAX_MONEY_AMOUNT}. Reduce MRP, GST, or discount.`;
    }

    // 8 — Images min 1
    if (!hasAnyImage) {
      e.images = "Please keep or upload at least 1 product image.";
    }

    setErrs(e);
    const ok = Object.keys(e).length === 0;
    if (!ok) {
      scrollToFirstError(e);
      if (e.gstSgstPercent) toast.error(e.gstSgstPercent);
      else if (e.discountPercent) toast.error(e.discountPercent);
      else if (e.mrp) toast.error(e.mrp);
      else if (e.quantityAvailable) toast.error(e.quantityAvailable);
      else if (e.images) toast.error(e.images);
      else toast.error("Please fix the highlighted fields.");
    }
    return ok;
  };

  const submit = async () => {
    try {
      if (!validate()) {
        return;
      }

      const confirmMessage = "Are you sure you want to submit ?";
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

      setSubmitting(true);

      const fd = new FormData();

      Object.entries(model).forEach(([key, value]) => {
        // For GST and Discount fields, convert empty string to 0

        if (
          ["gstSgstPercent", "gstCgstPercent", "gstIgstPercent", "discountPercent"].includes(key)
        ) {
          fd.append(key, value === "" || value === null ? "0" : value);
        } else if (key === "dimensionUnit" || key === "weightUnit") {
          fd.append(key, value ? String(value).trim().toUpperCase() : value);
        } else {
          fd.append(key, value);
        }
      });
      fd.append("discountAmount", priceBreakup.discountAmount);
      fd.append("gstSgstAmount", priceBreakup.sgstAmount);
      fd.append("gstCgstAmount", priceBreakup.cgstAmount);
      fd.append("gstIgstAmount", priceBreakup.igstAmount);
      fd.append("gstTotalAmount", priceBreakup.totalGstAmount);
      fd.append("salePrice", priceBreakup.salePrice);


      images.forEach((img, i) => {
        if (img?.file) {
          fd.append(`image${i + 1}`, img.file);
        }
      });

      const isQtyChanged =
        Number(model.quantityAvailable || 0) !==
        Number(originalValues.quantityAvailable || 0);
      const createReceipt = isQtyChanged;

      const updateRes = await api.post(
        `/api/inventory/update-by-mapping/${pmsId}`,
        fd,
        { params: { createReceipt } },
      );
      const { unwrapApiResponse } = await import("../../utils/apiResponse");
      const updateResult = unwrapApiResponse(updateRes.data);
      const receiptNo = updateResult?.receiptNo;

      if (createReceipt) {
        if (!receiptNo) {
          throw new Error("Receipt number was not returned");
        }
        toast.success("Inventory updated successfully");
        navigate(`/admin/receipt/ShowReceiptPdf/${receiptNo}`, {
          state: { backTo: "/admin/viewinventory" },
        });
      } else {
        toast.success("Inventory updated successfully");
      }

    } catch (e) {
      console.error("Inventory update failed", e);
      await Swal.fire(
        "Error",
        e?.response?.data?.message ||
          e?.message ||
          "Update failed. Inventory and receipt were not saved.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };


  if (loading) {
    return (
      <div className="text-center mt-5">
        <Spinner animation="border" />
      </div>
    );
  }

  /* ---------------- UI (SAME AS ADD FORM) ---------------- */
  return (
    <Container fluid className="p-4" style={{ background: "#fff0f6" }}>
      <Card className="shadow-sm">
        <Card.Body>
          <h4 style={{ color: "#d63384" }}>Edit Inventory </h4>

          {/* ===== BASIC DETAILS (READ ONLY) ===== */}
          <Row className="g-3 mt-2">
            <Col md={4}>
              <Form.Label>Warehouse</Form.Label>
              <Form.Control value={model.wareHouseName || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>Category</Form.Label>
              <Form.Control value={model.categoryName || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>Sub Category</Form.Label>
              <Form.Control value={model.subCategoryName || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>Product Name</Form.Label>
              <Form.Control value={model.productName || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>Supplier Mapping (PMS)</Form.Label>
              <Form.Control value={model.productMappingId} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>SHG Code / Supplier ID</Form.Label>
              <Form.Control value={model.supplierId || model.supplierId || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>Supplier Entity Type</Form.Label>
              <Form.Control
                value={
                  model.supplierEntityType === "1" ? "PG" :
                    model.supplierEntityType === "2" ? "FPO" :
                      model.supplierEntityType === "3" ? "SHG" : "Unknown"
                }
                disabled
              />
            </Col>

            <Col md={4}>
              <Form.Label>Unit (UOM)</Form.Label>
              <Form.Control value={model.unitName || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>Batch No</Form.Label>
              <Form.Control
                data-field="batchNo"
                value={model.batchNo || "NA"}
                disabled
                isInvalid={!!errs.batchNo}
              />
              {errs.batchNo && (
                <div className="text-danger small mt-1">{errs.batchNo}</div>
              )}
            </Col>

            <Col md={4}>
              <Form.Label>HSN Code</Form.Label>
              <Form.Control
                data-field="hsnCode"
                value={model.hsnCode || "NA"}
                disabled
                isInvalid={!!errs.hsnCode}
              />
              {errs.hsnCode && (
                <div className="text-danger small mt-1">{errs.hsnCode}</div>
              )}
            </Col>

            <Col md={4}>
              <Form.Label>
                Total Quantity <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                data-field="quantityAvailable"
                type="number"
                step="1"
                min="1"
                value={model.quantityAvailable}
                onChange={(e) => setField("quantityAvailable", e.target.value)}
                isInvalid={!!errs.quantityAvailable}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.quantityAvailable}
              </Form.Control.Feedback>
            </Col>
          </Row>

          {/* ===== PACKAGING / SHIPPING DETAILS ===== */}
          <Row className="g-3 mt-2">
            <Col md={12}>
              <Card className="mb-3 border">
                <Card.Header
                  className="fw-bold"
                  style={{
                    background: "#fff0f6",
                    color: "#d63384",
                  }}
                >
                  Packaging Details 
                </Card.Header>
                <Card.Body>
                  <Row className="g-3">
                 

                    <Col md={3}>
                      <Form.Label>
                        Dimension Unit <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        data-field="dimensionUnit"
                        value={model.dimensionUnit}
                        onChange={(e) =>
                          setField("dimensionUnit", e.target.value)
                        }
                        isInvalid={!!errs.dimensionUnit}
                        style={pink}
                      >
                        {DIMENSION_UNITS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {u.label}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errs.dimensionUnit}
                      </Form.Control.Feedback>
                     
                    </Col>

                    <Col md={3}>
                      <Form.Label>
                        Length <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        data-field="packageLength"
                        type="number"
                        step="0.01"
                        min="0"
                        value={model.packageLength}
                        onChange={(e) =>
                          setField("packageLength", e.target.value)
                        }
                        isInvalid={!!errs.packageLength}
                        style={pink}
                        placeholder={`In ${model.dimensionUnit}`}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.packageLength}
                      </Form.Control.Feedback>
                    </Col>

                    <Col md={3}>
                      <Form.Label>
                        Width <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        data-field="packageWidth"
                        type="number"
                        step="0.01"
                        min="0"
                        value={model.packageWidth}
                        onChange={(e) => setField("packageWidth", e.target.value)}
                        isInvalid={!!errs.packageWidth}
                        style={pink}
                        placeholder={`In ${model.dimensionUnit}`}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.packageWidth}
                      </Form.Control.Feedback>
                    </Col>

                    <Col md={3}>
                      <Form.Label>
                        Height <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        data-field="packageHeight"
                        type="number"
                        step="0.01"
                        min="0"
                        value={model.packageHeight}
                        onChange={(e) =>
                          setField("packageHeight", e.target.value)
                        }
                        isInvalid={!!errs.packageHeight}
                        style={pink}
                        placeholder={`In ${model.dimensionUnit}`}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.packageHeight}
                      </Form.Control.Feedback>
                    </Col>

                    <Col md={4}>
                      <Form.Label>
                        Weight Unit <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        data-field="weightUnit"
                        value={model.weightUnit}
                        onChange={(e) => setField("weightUnit", e.target.value)}
                        isInvalid={!!errs.weightUnit}
                        style={pink}
                      >
                        {WEIGHT_UNITS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {u.label}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errs.weightUnit}
                      </Form.Control.Feedback>
                    </Col>

                    <Col md={4}>
                      <Form.Label>
                        Weight <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        data-field="packageWeight"
                        type="number"
                        step="0.001"
                        min="0"
                        value={model.packageWeight}
                        onChange={(e) =>
                          setField("packageWeight", e.target.value)
                        }
                        isInvalid={!!errs.packageWeight}
                        style={pink}
                        placeholder={`In ${model.weightUnit}`}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.packageWeight}
                      </Form.Control.Feedback>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <hr />

          {/* ===== PRICING & TAX (EDITABLE) ===== */}
          <Row className="g-3">


            {/* ================= GST & PRICING DETAILS ================= */}
            <Col md={12}>
              <Card className="mb-3 border">
                <Card.Header
                  className="fw-bold"
                  style={{
                    background: "#fff0f6",
                    color: "#d63384",
                  }}
                >
                  GST & Pricing Details
                </Card.Header>


                <Card.Body>
                  <Row className="g-3">

                    {/* GST SECTION */}
                    <Col md={12} className="fw-bold text-muted">
                      GST Details
                    </Col>

                    <Col md={4}>
                      <Form.Label>
                        GST SGST % <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        data-field="gstSgstPercent"
                        type="number"
                        step="0.01"
                        value={model.gstSgstPercent}
                        disabled
                        isInvalid={!!errs.gstSgstPercent}
                        style={pink}
                      />
                    </Col>

                    <Col md={4}>
                      <Form.Label>GST CGST %</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        disabled
                        value={model.gstCgstPercent}
                        style={pink}
                      />
                    </Col>

                    <Col md={4}>
                      <Form.Label>GST IGST %</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        disabled
                        value={model.gstIgstPercent}
                        style={pink}
                      />
                    </Col>
                    {(errs.gstSgstPercent || gstError) && (
                      <Col md={12}>
                        <div className="text-danger small" role="alert">
                          {errs.gstSgstPercent || gstError}
                        </div>
                      </Col>
                    )}

                    <hr />

                    {/* PRICE SECTION */}
                    <Col md={12} className="fw-bold text-muted">
                      Price Details
                    </Col>

                    <Col md={4}>
                      <Form.Label>
                        MRP <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        data-field="mrp"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={MAX_MONEY_AMOUNT}
                        value={model.mrp}
                        onChange={(e) => setField("mrp", e.target.value)}
                        isInvalid={!!errs.mrp}
                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.mrp}
                      </Form.Control.Feedback>
                    </Col>

                    <Col md={4}>
                      <Form.Label>Discount %</Form.Label>
                      <Form.Control
                        data-field="discountPercent"
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={model.discountPercent}
                        onChange={(e) => handleDiscountChange(e.target.value)}
                        onBlur={() => {
                          const v = model.discountPercent;
                          if (v === "" || v === null || v === undefined) return;
                          handleDiscountChange(v);
                        }}
                        isInvalid={!!errs.discountPercent}
                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.discountPercent}
                      </Form.Control.Feedback>
                    </Col>

                    <Col md={4}>
                      <Form.Label>Sale Price</Form.Label>
                      <Form.Control
                        value={model.salePrice}
                        disabled
                        style={pink}
                      />
                    </Col>

                  </Row>
                </Card.Body>
              </Card>
            </Col>

            {/* GST & PRICE BREAKUP */}
            <Col md={12}>
              <Card className="p-3 bg-light border">
                <Row className="small text-center">

                  <Col md={2}>
                    <div className="text-muted">Discount</div>
                    <div className="fw-bold">
                      ₹ {priceBreakup.discountAmount}
                    </div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">MRP + GST</div>
                    <div className="fw-bold">
                      ₹ {priceBreakup.basePrice}
                    </div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">SGST Amount</div>
                    <div className="fw-bold">
                      ₹ {priceBreakup.sgstAmount}
                    </div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">CGST Amount</div>
                    <div className="fw-bold">
                      ₹ {priceBreakup.cgstAmount}
                    </div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">IGST Amount</div>
                    <div className="fw-bold">
                      ₹ {priceBreakup.igstAmount}
                    </div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">Total GST</div>
                    <div className="fw-bold">
                      ₹ {priceBreakup.totalGstAmount}
                    </div>
                  </Col>

                  <Col md={12} className="text-end mt-3">
                    <span
                      style={{
                        fontSize: 18,
                        fontWeight: "bold",
                        color: "#198754",
                      }}
                    >
                      Sale Price (Payable): ₹ {priceBreakup.salePrice}
                    </span>
                  </Col>

                </Row>
              </Card>
            </Col>



          </Row>

          <hr />
          <div data-field="images">
            <div className="text-danger mb-2" style={{ fontSize: 12 }}>
              Please upload images in JPG, JPEG, PNG, or WEBP format (max 2 MB).
            </div>
            {errs.images && (
              <div className="text-danger mb-2" style={{ fontSize: 12 }}>
                {errs.images}
              </div>
            )}
          </div>
          {/* ===== IMAGES (EDITABLE) ===== */}
          <Row className="g-4 mt-3">
            {images.map((img, i) => {
              const hasOriginalImage = !!originalImages[i];
              const canReplace = hasOriginalImage || img;

              return (
                <Col md={2} key={i} className="text-center">
                  <div
                    style={{
                      width: 120,
                      height: 120,
                      margin: "0 auto",
                      border: replaceImage[i]
                        ? "2px solid #d63384"
                        : "1.5px solid #f1b6d1",
                      borderRadius: 8,
                      background: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor:
                        hasOriginalImage && !replaceImage[i]
                          ? "not-allowed"
                          : "pointer",
                      transition: "all 0.2s ease",
                      boxShadow: img
                        ? "0 4px 12px rgba(0,0,0,0.08)"
                        : "none",
                    }}
                  >
                    <input
                      type="file"
                      hidden
                      id={`img-${i}`}
                      accept="image/jpeg,image/png,image/webp,image/bmp"
                      disabled={hasOriginalImage && !replaceImage[i]}
                      onChange={(e) => handleImageUpload(e, i)}
                    />

                    <label
                      htmlFor={`img-${i}`}
                      style={{
                        margin: 0,
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {img ? (
                        <img
                          src={img.preview}
                          alt={`img-${i}`}
                          style={{
                            width: 100,
                            height: 100,
                            objectFit: "cover",
                            borderRadius: 6,
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            color: "#d63384",
                            textAlign: "center",
                            fontSize: 12,
                            opacity: 0.9,
                          }}
                        >
                          <div style={{ fontSize: 26, marginBottom: 4 }}>📷</div>
                          Upload Image
                        </div>
                      )}
                    </label>
                  </div>

                  {/* Replace checkbox */}
                  {canReplace && (
                    <Form.Check
                      className="mt-2 small"
                      label="Replace image"
                      checked={replaceImage[i]}
                      onChange={() => toggleReplace(i)}
                    />
                  )}
                </Col>
              );
            })}
          </Row>



          <div className="mt-4">
            <Button disabled={submitting} onClick={submit}>
              {submitting ? "Updating..." : "Update Inventory"}
            </Button>
          </div>
        </Card.Body>

      </Card>
    </Container>
  );
}
