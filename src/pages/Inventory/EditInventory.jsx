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
import { createReceipt } from "../../services/receiptService";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { getCategories } from "../../services/categoryService";
import api from "../../services/api";
import { httpGet } from "../../services/inventoryService";
import Swal from "sweetalert2";
import { round2 } from "../../utils/priceUtils";
import { toast } from "react-toastify";
const pink = { borderColor: "#d63384" };
const API_BASE = process.env.REACT_APP_API_URL;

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

        const res = await httpGet(`/api/inventory/by-pms-id/${pmsId}`);

        // setModel({
        //   warehouseId: String(res.warehouseId || ""),
        //   categoryId: String(res.categoryId || ""),
        //   subCategoryId: String(res.subCategoryId || ""),
        //   productMasterId: String(res.productMasterId || ""),
        //   productMappingId: String(res.productMappingId || ""),
        //   supplierId: res.supplierId || "",
        //   supplierEntityType: res.supplierEntityType || "3",
        //   uomId: String(res.uomId || ""),
        //   batchNo: res.batchNo || "",
        //   hsnCode: res.hsnCode || "",
        //   gstSgstPercent: res.gstSgstPercent ?? "",
        //   gstCgstPercent: res.gstCgstPercent ?? "",
        //   gstIgstPercent: res.gstIgstPercent ?? "",
        //   mrp: res.mrp ?? "",
        //   msp: res.msp ?? "",
        //   salePrice: res.salePrice ?? "",
        //   discountPercent: res.discountPercent ?? "",
        //   quantityTotal: res.quantityTotal ?? "",
        //   quantityReserved: res.quantityReserved ?? "",
        // });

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
    const file = e.target.files[0];
    if (!file) return;

    const copy = [...images];
    copy[index] = { file, preview: URL.createObjectURL(file) };
    setImages(copy);

    // jaise hi image select ho, replace checkbox future ke liye enable
    setReplaceImage((prev) => {
      const r = [...prev];
      r[index] = true;
      return r;
    });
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

      // 🔹 Replace ON → fetched image hata do
      if (!replaceImage[index]) {
        c[index] = null;
      }
      // 🔹 Replace OFF → original image wapas lao
      else {
        c[index] = originalImages[index];
      }

      return c;
    });
  };


  /* ---------------- SUBMIT UPDATE ---------------- */
  const validatePackageFields = () => {
    const e = {};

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
    }

    if (!model.weightUnit) {
      e.weightUnit = "Please select a weight unit (Gram or KG).";
    }

    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    try {

      if (
        Number(model.gstSgstPercent) <= 0 ||
        Number(model.gstCgstPercent) <= 0 ||
        Number(model.gstIgstPercent) <= 0
      ) {
        alert("GST values cannot be zero");
        return;
      }

      if (!validatePackageFields()) {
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

      // await fetch(`${API_BASE}/api/inventory/update-by-mapping/${pmsId}`, {
      //   method: "POST",
      //   body: fd,
      //   credentials: "include",
      // });
      await api.post(`/api/inventory/update-by-mapping/${pmsId}`, fd);

      /* ===== CREATE RECEIPT (ADDED) ===== */
      const receiptPayload = {
        warehouseId: num(model.warehouseId),
        productMasterId: num(model.productMasterId),
        productMappingId: num(model.productMappingId),
        categoryId: num(model.categoryId),
        subCategoryId: num(model.subCategoryId),
        supplierId: model.supplierId,
        supplierEntityType: model.supplierEntityType,
        uomId: num(model.uomId),
        batchNo: model.batchNo,
        hsnCode: model.hsnCode,
        mrp: Number(model.mrp),
        msp: Number(model.msp),
        salePrice: priceBreakup.salePrice,
        receivedQuantity: Number(model.quantityAvailable),
      };

      const isMrpChanged =
        Number(model.mrp || 0) !== Number(originalValues.mrp || 0);

      const isQtyChanged =
        Number(model.quantityAvailable || 0) !== Number(originalValues.quantityAvailable || 0);

      const isDiscountChanged =
        Number(model.discountPercent || 0) !== Number(originalValues.discountPercent || 0);

      const shouldCreateReceipt =
         isQtyChanged //|| isMrpChanged  || isDiscountChanged;
        
      if (shouldCreateReceipt) {
        try {
          const receiptResp = await createReceipt(receiptPayload);

          const receiptNo =
            receiptResp?.[0]?.receiptNo ||
            receiptResp?.data?.[0]?.receiptNo;

          if (!receiptNo) {
            throw new Error("Receipt number not returned");
          }

          navigate(`/admin/receipt/ShowReceiptPdf/${receiptNo}`, {
            state: { backTo: "/admin/viewinventory" },
          });

        } catch (receiptError) {
          toast.error("Receipt creation failed");
          console.error("Receipt creation failed:", receiptError);
        }
      } else {
        console.log("No changes → Skipping receipt API");
      }

    toast.success("Inventory updated successfully");

    } catch (e) {
      alert("Update failed");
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
              <Form.Control value={model.batchNo || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label>HSN Code</Form.Label>
              <Form.Control value={model.hsnCode || "NA"} disabled />
            </Col>

            <Col md={4}>
              <Form.Label> Total Quantity</Form.Label>
              <Form.Control value={model.quantityAvailable}
                onChange={(e) => setField("quantityAvailable", e.target.value)} />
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
                        type="number"
                        step="0.01"
                        value={model.gstSgstPercent}
                        disabled
                        style={pink}
                      />

                      <Form.Control.Feedback type="invalid">

                      </Form.Control.Feedback>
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
                        type="number"
                        step="0.01"
                        min="0"
                        value={model.mrp}
                        onChange={(e) => setField("mrp", e.target.value)}

                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">

                      </Form.Control.Feedback>
                    </Col>

                    {/* <Col md={4}>
                      <Form.Label>
                        MSP <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        min="0"
                        value={model.msp}
                        onChange={(e) => setField("msp", e.target.value)}

                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">

                      </Form.Control.Feedback>
                    </Col> */}

                    <Col md={4}>
                      <Form.Label>Discount %</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={model.discountPercent}
                        onChange={(e) => setField("discountPercent", e.target.value)}

                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">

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

          {gstError && (
            <div style={{ color: "red", fontSize: 13, marginTop: 4 }}>
              {gstError}
            </div>
          )}

          <hr />
          <div className="text-danger mb-2" style={{ fontSize: 12 }}>
            Please upload images in JPG, JPEG, PNG, or WEBP format.
          </div>
          {/* ===== IMAGES (EDITABLE) ===== */}
          {/* <Row>
            {images.map((img, i) => (
              <Col md={2} key={i} className="text-center">
                <div style={{ border: "2px dashed #e91e63", padding: 10 }}>
                  <input
                    type="file"
                    hidden
                    id={`img-${i}`}
                    disabled={!replaceImage[i]}
                    onChange={(e) => handleImageUpload(e, i)}
                  />
                  <label htmlFor={`img-${i}`}>
                    {img ? (
                      <img src={img.preview} width="80" height="80" />
                    ) : (
                      <span>Image {i + 1}</span>
                    )}
                  </label>
                </div>

                <Form.Check
                  label="Replace this image?"
                  checked={replaceImage[i]}
                  onChange={() => toggleReplace(i)}
                />
              </Col>
            ))}
          </Row> */}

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
