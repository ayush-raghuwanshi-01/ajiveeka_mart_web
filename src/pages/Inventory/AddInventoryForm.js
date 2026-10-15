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
// import { httpGet, httpPost } from "../../services/inventoryService";
import { getCategories } from "../../services/categoryService";
import api from "../../services/api";
import Swal from "sweetalert2";

import { createReceipt } from "../../services/receiptService";

import { round2 } from "../../utils/priceUtils";
const imageBoxStyle = (active, hasImage, disabled) => ({
  width: 120,
  height: 120,
  margin: "0 auto",
  border: active ? "2px solid #d63384" : "1.5px solid #f1b6d1",
  borderRadius: 10,
  background: "#fff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: disabled ? "not-allowed" : "pointer",
  transition: "all 0.2s ease",
  boxShadow: hasImage ? "0 6px 14px rgba(214,51,132,0.15)" : "none",
});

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
const isNum = (v) =>
  v !== "" && v !== null && v !== undefined && !isNaN(Number(v));
const inRange = (v, min, max) =>
  isNum(v) && Number(v) >= min && Number(v) <= max;

export default function AddInventoryForm() {
  const navigate = useNavigate();
  const { state } = useLocation(); // { product, filters }
  const { demography } = useContext(AuthContext);

  const product = state?.product || {};
  const prevFilters = state?.filters || {};

  //New state add karo (5 checkboxes ke liye)
  const [replaceImage, setReplaceImage] = useState([
    false,
    false,
    false,
    false,
    false,
  ]);

  const [originalImages, setOriginalImages] = useState([
    null,
    null,
    null,
    null,
    null,
  ]);

  // demography defaults
  const { districtId, blockId } = useMemo(() => {
    const d = demography || {};
    return {
      districtId: d?.districtDemographyId || d?.districtId || "",
      blockId: d?.blockDemographyId || d?.blockId || "",
    };
  }, [demography]);

  // master lists
  const [categories, setCategories] = useState([]);
  const [subcats, setSubcats] = useState([]);
  const [loadingCats, setLoadingCats] = useState(true);

  // warehouses
  const [warehouses, setWarehouses] = useState([]);
  const [loadingWarehouses, setLoadingWarehouses] = useState(true);

  // form model (IDs will be posted)
  const [model, setModel] = useState({
    warehouseId: "1",
    // classification
    categoryId: "",
    subCategoryId: "",
    // required ids from product
    productMasterId: product?.productMasterId || "",
    productMappingId: product?.pmsId || "",
    // supplier (SHG)
    supplierId: product?.shgGroupCode || "",
    supplierEntityType: "3", // SHG
    // pricing/info
    uomId: product?.uomId || "",
    batchNo: "",
    hsnCode: "",
    gstSgstPercent: "",
    gstCgstPercent: "",
    gstIgstPercent: "",
    mrp: product?.priceMRP ?? "",
    msp: product?.priceMSP ?? "",
   salePrice: product?.priceMRP ?? "",

    discountPercent: "",
    quantityTotal: product?.quantity ?? "",
    minQuantity: product?.minQuantity ?? "",
    maxQuantity: product?.maxQuantity ?? "",
    packageLength: "",
    packageWidth: "",
    packageHeight: "",
    packageWeight: "",
    dimensionUnit: "CM",
    weightUnit: "KG",
    //quantityReserved: 0,
  });

  // Units
  const [units, setUnits] = useState([]);

  // UI labels for read-only name display
  const [labels, setLabels] = useState({
    categoryName: product?.categoryName || "",
    subCategoryName: product?.subCategoryName || "",
    productMasterName: product?.productName || "",
    supplierMappingName: "",
  });

  const [errs, setErrs] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // ------------- IMAGES STATE (5 SLOTS) -------------
  const [images, setImages] = useState([null, null, null, null, null]);

  const handleImageUpload = (e, index) => {
    const file = e.target.files[0];
    if (!file) return;

    const updated = [...images];
    updated[index] = {
      file,
      preview: URL.createObjectURL(file),
    };
    setImages(updated);
  };

  const hasAnyImage = images.some((img) => img && (img.file || img.preview));

  const initialImagesFromState = state?.images || [];

  useEffect(() => {
    if (initialImagesFromState.length) {
      const imgs = [null, null, null, null, null].map((_, i) => {
        const url = initialImagesFromState[i];
        return url
          ? { file: null, preview: `${API_BASE}${url}` } // sirf preview ke liye
          : null;
      });
      setImages(imgs);
      setOriginalImages(imgs); // ← yahan bhi set kar do originalImages
    }
  }, [initialImagesFromState]);

  // -----------------------------------------------------
  // LOAD UNITS
  // -----------------------------------------------------
  const loadUnits = async () => {
    try {
      const resp = await api.get("/department/fetchUnits");
      setUnits(resp.data || []);
    } catch (err) {
      console.error("Error loading units", err);
    }
  };

  const handleGstChange = (value) => {
    // allow empty, digits, and decimal typing
    if (!/^\d*\.?\d*$/.test(value)) return;

    setModel((m) => ({
      ...m,
      gstSgstPercent: value,
      gstCgstPercent: value,
    }));
  };
  const computedIgst = useMemo(() => {
    const sgst = Number(model.gstSgstPercent);
    const cgst = Number(model.gstCgstPercent);

    // allow empty / partial typing
    if (isNaN(sgst) || isNaN(cgst)) return "";

    return (sgst + cgst).toFixed(2);
  }, [model.gstSgstPercent, model.gstCgstPercent]);

  // const priceBreakup = useMemo(() => {
  //   const msp = Number(model.msp);
  //   const discountPercent = Number(model.discountPercent);
  //   const sgst = Number(model.gstSgstPercent);
  //   const cgst = Number(model.gstCgstPercent);
  //   const igst = Number(computedIgst);

  //   if (isNaN(msp) || msp <= 0) {
  //     return {
  //       discountAmount: 0,
  //       basePrice: 0,
  //       sgstAmount: 0,
  //       cgstAmount: 0,
  //       igstAmount: 0,
  //       totalGstAmount: 0,
  //       salePrice: 0,
  //     };
  //   }

  //   // 1️⃣ Discount
  //   const discountAmount = discountPercent
  //     ? round2((msp * discountPercent) / 100)
  //     : 0;

  //   // 2️⃣ Base Price
  //   const basePrice = round2(msp - discountAmount);

  //   // 3️⃣ GST breakup
  //   const sgstAmount = sgst ? round2((basePrice * sgst) / 100) : 0;
  //   const cgstAmount = cgst ? round2((basePrice * cgst) / 100) : 0;
  //   const igstAmount = igst ? round2((basePrice * igst) / 100) : 0;

  //   // 👉 default same-state: SGST + CGST
  //   const totalGstAmount = round2(sgstAmount + cgstAmount);

  //   // 4️⃣ Final Sale Price
  //   const salePrice = round2(basePrice + totalGstAmount);

  //   return {
  //     discountAmount,
  //     basePrice,
  //     sgstAmount,
  //     cgstAmount,
  //     igstAmount,
  //     totalGstAmount,
  //     salePrice,
  //   };
  // }, [
  //   model.msp,
  //   model.discountPercent,
  //   model.gstSgstPercent,
  //   model.gstCgstPercent,
  //   computedIgst,
  // ]);

  const priceBreakup = useMemo(() => {
  const mrp = Number(model.mrp);
  const discountPercent = Number(model.discountPercent);
  const sgst = Number(model.gstSgstPercent);
  const cgst = Number(model.gstCgstPercent);
  const igst = Number(computedIgst);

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

  // same-state case
  const totalGstAmount = round2(sgstAmount + cgstAmount);

  // 2️⃣ Price after GST
  const priceAfterGst = round2(mrp + totalGstAmount);

  // 3️⃣ Discount on GST inclusive price
  const discountAmount = discountPercent
    ? round2((priceAfterGst * discountPercent) / 100)
    : 0;

  // 4️⃣ Final Sale Price
  const salePrice = round2(priceAfterGst - discountAmount);

  return {
    discountAmount,
    basePrice: priceAfterGst, // renamed meaning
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
  computedIgst,
]);


  useEffect(() => {
    setModel((m) => ({
      ...m,
      salePrice: priceBreakup.salePrice,
    }));
  }, [priceBreakup.salePrice]);

  useEffect(() => {
    loadUnits(); // always load units
  }, []);

  // ---------------- LOAD CATEGORIES ----------------
  useEffect(() => {
    (async () => {
      setLoadingCats(true);
      try {
        const cats = await getCategories();
        const safe = Array.isArray(cats) ? cats : [];
        setCategories(safe);

        if (product?.categoryName) {
          const pName = String(product.categoryName).trim().toLowerCase();
          let foundCat = null;

          for (const c of safe) {
            const cn = (c.categoryName || "").toLowerCase();
            const cnh = (c.categoryNameHindi || "").toLowerCase();
            if (cn === pName || cnh === pName) {
              foundCat = c;
              break;
            }

            if (Array.isArray(c.childList)) {
              const hit = c.childList.find((s) => {
                const sn = (s.categoryName || "").toLowerCase();
                const snh = (s.categoryNameHindi || "").toLowerCase();
                return sn === pName || snh === pName;
              });
              if (hit) {
                foundCat = c;
                setSubcats(
                  c.childList.map((s) => ({ id: s.id, name: s.categoryName })),
                );
                setModel((m) => ({
                  ...m,
                  categoryId: String(c.id),
                  subCategoryId: String(hit.id),
                }));
                setLabels((L) => ({
                  ...L,
                  categoryName: c.categoryName || "",
                  subCategoryName: hit.categoryName || "",
                }));
                return;
              }
            }
          }

          if (foundCat) {
            setModel((m) => ({ ...m, categoryId: String(foundCat.id) }));
            setSubcats(
              Array.isArray(foundCat.childList)
                ? foundCat.childList.map((s) => ({
                    id: s.id,
                    name: s.categoryName,
                  }))
                : [],
            );
            setLabels((L) => ({
              ...L,
              categoryName: foundCat.categoryName || "",
            }));
          }
        }
      } catch (e) {
        console.error("Failed to load categories", e);
        setCategories([]);
      } finally {
        setLoadingCats(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When user manually changes category, refresh subcats and clear selected subcat
  useEffect(() => {
    if (!model.categoryId) {
      setSubcats([]);
      setModel((m) => ({ ...m, subCategoryId: "" }));
      setLabels((L) => ({
        ...L,
        categoryName: "",
        subCategoryName: "",
      }));
      return;
    }
    const cat = categories.find(
      (c) => String(c.id) === String(model.categoryId),
    );
    const children = Array.isArray(cat?.childList) ? cat.childList : [];
    setSubcats(children.map((s) => ({ id: s.id, name: s.categoryName })));
    setLabels((L) => ({ ...L, categoryName: cat?.categoryName || "" }));
    setModel((m) => ({ ...m, subCategoryId: "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.categoryId, categories]);

  // Supplier mapping label
  useEffect(() => {
    const label = [
      product?.productName ? `Product: ${product.productName}` : "",
      product?.pmsId ? `PMS #${product.pmsId}` : "",
      product?.groupName
        ? `SHG: ${product.groupName}`
        : product?.shgGroupCode
          ? `SHG: ${product.shgGroupCode}`
          : "",
    ]
      .filter(Boolean)
      .join("  |  ");
    setLabels((L) => ({
      ...L,
      productMasterName: product?.productName || "",
      supplierMappingName: label,
    }));
  }, [product]);

  // Load warehouses for current district/block
  useEffect(() => {
    (async () => {
      setLoadingWarehouses(true);
      try {
        const res = await api.get("/api/warehouses", {
          params: {
            districtId: districtId || "",
            blockId: blockId || "",
            page: 0,
            size: 200,
          },
        });
        console.log("res::", res);
        const list = Array.isArray(res.data?.content) ? res.data.content : [];
        const mapped = list.map((w) => ({
          id: w.id ?? w.warehouseId ?? w.code,
          label: w.name
            ? `${w.name}${w.code ? ` (${w.code})` : ""}`
            : String(w.id ?? ""),
        }));
        setWarehouses(mapped);
        if (!model.warehouseId && mapped.length) {
          setModel((m) => ({ ...m, warehouseId: String(mapped[0].id ?? "") }));
        }
      } catch (e) {
        console.error("Failed to load warehouses", e);
        setWarehouses([]);
      } finally {
        setLoadingWarehouses(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtId, blockId]);

  const toggleReplace = (index) => {
    const updated = [...replaceImage];
    updated[index] = !updated[index];
    setReplaceImage(updated);

    if (updated[index]) {
      // Checkbox tick hua → image hatao
      setImages((prev) => {
        const copy = [...prev];
        copy[index] = null;
        return copy;
      });
    } else {
      // Checkbox uncheck hua → original image restore karo
      setImages((prev) => {
        const copy = [...prev];
        copy[index] = originalImages[index];
        return copy;
      });
    }
  };

  const setField = (k, v) => setModel((m) => ({ ...m, [k]: v }));

  const validate = () => {
    const e = {};

    // Category mandatory
    if (!model.categoryId) {
      e.categoryId = "Category is required.";
    }

    // Sub Category mandatory
    if (!model.subCategoryId) {
      e.subCategoryId = "Sub Category is required.";
    }

    if (!model.warehouseId) e.warehouseId = "Warehouse is required.";
    if (!model.productMasterId)
      e.productMasterId = "Product Master ID is required.";
    if (!model.productMappingId)
      e.productMappingId = "Supplier Mapping (PMS) ID is required.";
    if (!model.supplierId) e.supplierId = "SHG Code / Supplier ID is required.";

    if (model.hsnCode && !/^\d{4,8}$/.test(String(model.hsnCode).trim())) {
      e.hsnCode = "HSN must be 4–8 digits.";
    }

    [
      "gstSgstPercent",
      // "gstCgstPercent",
      // "gstIgstPercent",
      "discountPercent",
    ].forEach((k) => {
      const v = model[k];

      if (v !== "" && v !== null && v !== undefined) {
        const num = Number(v);

        if (!inRange(v, 0, Number.MAX_SAFE_INTEGER)) {
          e[k] = "Must be a non-negative number.";
        } else if (num < 0) {
          e[k] = "Must be equal or greater than 0";
        } else if (num > 100) {
          e[k] = "Must be between 0 and 100";
        }
      } else if (k !== "discountPercent") {
        //discount is not mandatory field
        e[k] = "Enter a value";
      }
    });

    ["mrp", "salePrice"].forEach((k) => {
      const v = model[k];
      if (v !== "" && v !== null && v !== undefined) {
        if (!inRange(v, 0, Number.MAX_SAFE_INTEGER))
          e[k] = "Must be a non-negative number.";
        if (v < 1) e[k] = "Must be greater than 0";
      } else {
        e[k] = "Enter a value";
      }
    });

    if (
      model.quantityTotal === "" ||
      model.quantityTotal === null ||
      isNaN(Number(model.quantityTotal)) ||
      !Number.isInteger(Number(model.quantityTotal))
    ) {
      e.quantityTotal = "Quantity Total is required in whole number.";
    } else if (Number(model.quantityTotal) < 0) {
      e.quantityTotal = "Quantity Total cannot be negative.";
    }

    // ---- Quantity validations ----
    const totalQty = Number(model.quantityTotal);
    const minQty = Number(model.minQuantity);
    const maxQty = Number(model.maxQuantity);

    // Min Quantity
    if (
      model.minQuantity === "" ||
      model.minQuantity === null ||
      isNaN(minQty) ||
      !Number.isInteger(Number(model.minQuantity))
    ) {
      e.minQuantity = "Min Quantity is required in whole number.";
    } else {
      if (minQty < 1) {
        e.minQuantity = "Min Quantity cannot be less than 1.";
      }
      if (!isNaN(totalQty) && minQty > totalQty) {
        e.minQuantity = "Min Quantity cannot be greater than Total Quantity.";
      }
    }

    // Max Quantity
    if (
      model.maxQuantity === "" ||
      model.maxQuantity === null ||
      isNaN(maxQty) ||
      !Number.isInteger(Number(model.maxQuantity))
    ) {
      e.maxQuantity = "Max Quantity is required in whole number.";
    } else {
      if (!isNaN(totalQty) && maxQty > totalQty) {
        e.maxQuantity = "Max Quantity cannot be greater than Total Quantity.";
      }
      if (!isNaN(minQty) && maxQty < minQty) {
        e.maxQuantity = "Max Quantity cannot be less than Min Quantity.";
      }
    }

    // if (model.quantityReserved !== "" && model.quantityReserved !== null) {
    //   if (
    //     isNaN(Number(model.quantityReserved)) ||
    //     Number(model.quantityReserved) < 0
    //   ) {
    //     e.quantityReserved = "Reserved quantity must be ≥ 0.";
    //   } else if (
    //     Number(model.quantityReserved) > Number(model.quantityTotal || 0)
    //   ) {
    //     e.quantityReserved = "Reserved cannot exceed Total.";
    //   }
    // }

    // At least 1 image required
    if (!hasAnyImage) {
      e.images = "Please upload at least 1 product image.";
    }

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

  // ------------- uploadImages helper (use fetch + FormData) -------------
  // const uploadImages = async (inventoryId) => {
  //   const formData = new FormData();

  //   for (let i = 0; i < images.length; i++) {
  //     const img = images[i];

  //     if (!img) continue;

  //     if (img.file) {
  //       // User uploaded new image
  //       formData.append("files", img.file);
  //     } else if (img.preview && img.preview.startsWith("http")) {
  //       // populate image → convert preview URL to File
  //       const file = await urlToFile(img.preview, `image${i + 1}.jpg`);
  //       formData.append("files", file);
  //     }
  //   }

  //   try {
  //     await fetch(`${API_BASE}/api/inventory/${inventoryId}/images`, {
  //       method: "POST",
  //       body: formData,
  //       credentials: "include",
  //     });
  //   } catch (e) {
  //     console.error("Image upload failed", e);
  //   }
  // };
  const uploadImages = async (inventoryId) => {
    const formData = new FormData();

    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      if (!img?.file) continue;

      // ✅ upload if:
      // 1) original image nahi thi (new upload)
      // 2) ya replace checkbox tick hai
      if (!originalImages[i] || replaceImage[i]) {
        formData.append("files", img.file);
        formData.append("indexes", i + 1); // backend 1-based
      }
    }

    if (!formData.has("files")) return;

    // await fetch(`${API_BASE}/api/inventory/${inventoryId}/images`, {
    //   method: "POST",
    //   body: formData,
    //   credentials: "include",
    // });
    try {
      await api.post(`/api/inventory/${inventoryId}/images`, formData);
    } catch (e) {
      console.error("Image upload failed", e);
    }
  };

  // const urlToFile = async (url, filename) => {
  //   const res = await fetch(url);
  //   const blob = await res.blob();
  //   return new File([blob], filename, { type: blob.type });
  // };

  const submit = async () => {
    if (!validate()) return;

    const result = await Swal.fire({
      title: "Confirm Submission",
      text: "Are you sure you want to submit this inventory?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Submit",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d63384",
      cancelButtonColor: "#6c757d",
    });

    if (!result.isConfirmed) {
      return;
    }

    const payload = {
      warehouseId: num(model.warehouseId),
      productMasterId: num(model.productMasterId),
      productMappingId: num(model.productMappingId),
      categoryId: model.categoryId ? num(model.categoryId) : null,
      subCategoryId: model.subCategoryId ? num(model.subCategoryId) : null,
      supplierId: (model.supplierId || "").trim(),
      supplierEntityType: (model.supplierEntityType || "3").trim(),

      uomId: model.uomId ? num(model.uomId) : null,

      batchNo: (model.batchNo || "").trim(),
      hsnCode: (model.hsnCode || "").trim(),

      gstSgstPercent: isNum(model.gstSgstPercent)
        ? Number(model.gstSgstPercent)
        : 0,
      gstCgstPercent: isNum(model.gstCgstPercent)
        ? Number(model.gstCgstPercent)
        : 0,

      gstIgstPercent: computedIgst !== "" ? Number(computedIgst) : 0, // ← Yahan change kiya

      mrp: isNum(model.mrp) ? Number(model.mrp) : 0,
      msp: isNum(model.msp) ? Number(model.msp) : 0,
      salePrice: isNum(model.salePrice) ? Number(model.salePrice) : 0,
      discountPercent: isNum(model.discountPercent)
        ? Number(model.discountPercent)
        : 0,

      quantityTotal: Number(model.quantityTotal),
      minQuantity: Number(model.minQuantity),
      maxQuantity: Number(model.maxQuantity),

      //salePrice: priceBreakup.salePrice,
      discountAmount: priceBreakup.discountAmount,
      gstCgstAmount: priceBreakup.cgstAmount,
      gstSgstAmount: priceBreakup.sgstAmount,
      gstIgstAmount: priceBreakup.igstAmount,
      gstTotalAmount: priceBreakup.totalGstAmount,

      // quantityReserved: isNum(model.quantityReserved)
      //   ? Number(model.quantityReserved)
      //   : 0,

      imageUrl1: !replaceImage[0] ? product.image1 : null,
      imageUrl2: !replaceImage[1] ? product.image2 : null,
      imageUrl3: !replaceImage[2] ? product.image3 : null,
      imageUrl4: !replaceImage[3] ? product.image4 : null,
      imageUrl5: !replaceImage[4] ? product.image5 : null,

      packageLength: isNum(model.packageLength)
        ? Number(model.packageLength)
        : null,
      packageWidth: isNum(model.packageWidth) ? Number(model.packageWidth) : null,
      packageHeight: isNum(model.packageHeight)
        ? Number(model.packageHeight)
        : null,
      packageWeight: isNum(model.packageWeight)
        ? Number(model.packageWeight)
        : null,
      dimensionUnit: (model.dimensionUnit || "CM").trim().toUpperCase(),
      weightUnit: (model.weightUnit || "KG").trim().toUpperCase(),
    };

    try {
      setSubmitting(true);

      const res = await api.post("/api/inventory", payload);
      const inventoryId = res?.data?.id;

      if (inventoryId && hasAnyImage) {
        await uploadImages(inventoryId);
      }

      // ===== RECEIPT ADDITION =====
      const receiptPayload = {
        warehouseId: num(model.warehouseId),
        productMasterId: num(model.productMasterId),
        productMappingId: num(model.productMappingId),
        categoryId: model.categoryId ? num(model.categoryId) : null,
        subCategoryId: model.subCategoryId ? num(model.subCategoryId) : null,
        supplierId: (model.supplierId || "").trim(),
        supplierEntityType: (model.supplierEntityType || "3").trim(),
        uomId: model.uomId ? num(model.uomId) : null,
        batchNo: (model.batchNo || "").trim(),
        hsnCode: (model.hsnCode || "").trim(),
        mrp: isNum(model.mrp) ? Number(model.mrp) : null,
        msp: isNum(model.msp) ? Number(model.msp) : null,
        salePrice: isNum(model.salePrice) ? Number(model.salePrice) : null,
        sgstPercent: isNum(model.gstSgstPercent)
          ? Number(model.gstSgstPercent)
          : null,
        cgstPercent: isNum(model.gstCgstPercent)
          ? Number(model.gstCgstPercent)
          : null,
        receivedQuantity: Number(model.quantityTotal),
      };

      try {
        const receiptResp = await createReceipt(receiptPayload);

        // backend returns List<ReceiptResponseDto>
        const receiptNo =
          receiptResp?.[0]?.receiptNo || receiptResp?.data?.[0]?.receiptNo;

        if (!receiptNo) {
          throw new Error("Receipt number not returned");
        }

        navigate(`/admin/receipt/ShowReceiptPdf/${receiptNo}`, {
          state: { backTo: "/admin/addinventory" },
        });
      } catch (receiptError) {
        console.error("Receipt creation failed:", receiptError);
        Swal.fire("Error", "Receipt creation failed", "error");

        navigate("/admin/addinventory");
      }

      // try {
      //   const receiptResp = await createReceipt(receiptPayload);
      //   const receiptNo = receiptResp?.receiptNo;
      // } catch (receiptError) {
      //   console.error("Receipt creation failed:", receiptError);
      // }

      // RECEIPT Addition ends
      // navigate("/admin/addinventory", {
      //   state: { fromForm: true, filters: prevFilters },
      // });
    } catch (e) {
      console.error("Inventory upsert failed", e);
      alert("Failed to save inventory. Please check inputs and try again.");
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <Container
      fluid
      className="p-4"
      style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
    >
      <Row>
        <Col md={12} className="mb-3">
          <h3 style={{ color: "#d63384", fontWeight: "bold" }}>
            Add Inventory
          </h3>
        </Col>
      </Row>

      {/* Product + Supplier Mapping summary */}
      <Row className="mb-3">
        <Col md={12}>
          <Card className="shadow-sm">
            <Card.Body>
              <Row className="g-3">
                <Col md={8}>
                  <div className="fw-bold fs-5" style={{ fontSize: 18 }}>
                    {labels.productMasterName || "-"}
                  </div>
                  {product?.productNameHindi ? (
                    <div className="text-muted small">
                      {product.productNameHindi}
                    </div>
                  ) : null}

                  <div className="small text-muted mt-2">
                    <span className="me-3">
                      <strong> Category:</strong>{" "}
                      {labels.categoryName || product?.categoryName || "-"}
                    </span>
                    <span className="me-3">
                      <strong> Subcategory: </strong>
                      {labels.subCategoryName || "-"}
                    </span>
                    <span className="me-3">
                      <strong>SHG:</strong>{" "}
                      {product?.groupName || product?.shgGroupCode || "-"}
                    </span>
                    <span className="me-3">
                      <strong>District: </strong>
                      {product?.districtName || "-"}
                    </span>
                    <span>
                      <strong>Block:</strong> {product?.blockName || "-"}
                    </span>
                  </div>
                </Col>
                <Col md={4} className="text-end">
                  {product?.imageUrl1 ? (
                    <img
                      src={product.imageUrl1}
                      alt={product?.productName || "Product"}
                      style={{
                        width: 90,
                        height: 90,
                        objectFit: "cover",
                        borderRadius: 8,
                      }}
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  ) : null}
                </Col>
                <Col md={12}>
                  <div className="text-muted">
                    <strong>Mapping:</strong>{" "}
                    {labels.supplierMappingName || "-"}
                  </div>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Form + Images */}
      <Card className="shadow-sm">
        <Card.Body>
          <Row className="g-3">
            {/* Warehouse */}
            <Col md={4}>
              <Form.Label>
                Warehouse <span className="text-danger">*</span>
              </Form.Label>
              <Form.Select
                value={model.warehouseId}
                onChange={(e) => setField("warehouseId", e.target.value)}
                isInvalid={!!errs.warehouseId}
                style={pink}
                disabled={loadingWarehouses}
              >
                <option value="">-- Select --</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errs.warehouseId}
              </Form.Control.Feedback>
              {loadingWarehouses && <Spinner size="sm" className="mt-1" />}
            </Col>

            {/* Category */}
            <Col md={4}>
              <Form.Label>
                Category <span className="text-danger">*</span>
              </Form.Label>
              <Form.Select
                value={model.categoryId}
                onChange={(e) => setField("categoryId", e.target.value)}
                style={pink}
                disabled={loadingCats}
                isInvalid={!!errs.categoryId}
              >
                <option value="">-- Select Category --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.categoryName}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errs.categoryId}
              </Form.Control.Feedback>
            </Col>

            {/* Subcategory */}
            <Col md={4}>
              <Form.Label>
                Sub Category <span className="text-danger">*</span>
              </Form.Label>
              {/* <Form.Select
                value={model.subCategoryId}
                onChange={(e) => setField("subCategoryId", e.target.value)}
                style={pink}
                disabled={!subcats.length}
                  isInvalid={!!errs.subCategoryId}
              >
                <option value="">-- Select Sub Category --</option>
                {subcats.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Form.Select> */}
              <Form.Select
                value={model.subCategoryId}
                onChange={(e) => {
                  const subCatId = e.target.value;
                  setField("subCategoryId", subCatId);
                  const selectedSubCat = subcats.find(
                    (s) => String(s.id) === subCatId,
                  );
                  if (selectedSubCat) {
                    const parentCat = categories.find((c) =>
                      Array.isArray(c.childList)
                        ? c.childList.some((s) => String(s.id) === subCatId)
                        : false,
                    );
                    if (parentCat) {
                      const fullSubCat = parentCat.childList.find(
                        (s) => String(s.id) === subCatId,
                      );

                      setModel((m) => ({
                        ...m,
                        hsnCode: fullSubCat.hsnCode || "",
                        gstIgstPercent: fullSubCat.igst || "",
                        gstSgstPercent: fullSubCat.sgst || "",
                        gstCgstPercent: fullSubCat.cgst || "",
                      }));
                    }
                  }
                }}
                style={pink}
                disabled={!subcats.length}
                isInvalid={!!errs.subCategoryId}
              >
                <option value="">-- Select Sub Category --</option>
                {subcats.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errs.subCategoryId}
              </Form.Control.Feedback>
            </Col>

            {/* Product Master */}
            <Col md={6}>
              <Form.Label>Product Name</Form.Label>
              <InputGroup>
                <Form.Control
                  type="text"
                  value={labels.productMasterName || ""}
                  readOnly
                  style={pink}
                />
              </InputGroup>
              <div className="small text-muted mt-1">
                ID to be saved: {model.productMasterId || "-"}
              </div>
              {errs.productMasterId && (
                <div className="invalid-feedback d-block">
                  {errs.productMasterId}
                </div>
              )}
            </Col>

            {/* Supplier Mapping */}
            <Col md={6}>
              <Form.Label>Supplier Mapping (PMS)</Form.Label>
              <InputGroup>
                <Form.Control
                  type="text"
                  value={labels.supplierMappingName || ""}
                  readOnly
                  style={pink}
                />
              </InputGroup>
              <div className="small text-muted mt-1">
                ID to be saved: {model.productMappingId || "-"}
              </div>
              {errs.productMappingId && (
                <div className="invalid-feedback d-block">
                  {errs.productMappingId}
                </div>
              )}
            </Col>

            {/* SHG / Supplier */}
            <Col md={4}>
              <Form.Label>
                SHG Code / Supplier ID <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                value={model.supplierId}
                onChange={(e) => setField("supplierId", e.target.value)}
                isInvalid={!!errs.supplierId}
                style={pink}
                readOnly
              />
              <Form.Control.Feedback type="invalid">
                {errs.supplierId}
              </Form.Control.Feedback>
            </Col>
            <Col md={4}>
              <Form.Label>
                Supplier Entity Type <span className="text-danger">*</span>
              </Form.Label>
              <Form.Select
                value={model.supplierEntityType}
                onChange={(e) => setField("supplierEntityType", e.target.value)}
                style={pink}
              >
                <option value="1">PG</option>
                <option value="2">FPO</option>
                <option value="3">SHG</option>
              </Form.Select>
            </Col>

            {/* UOM */}
            <Col md={4}>
              <Form.Label>
                Select Unit <span className="text-danger">*</span>
              </Form.Label>
              <Form.Select
                value={model.uomId}
                onChange={(e) => setField("uomId", e.target.value)}
                style={pink}
              >
                <option value="">Select Unit</option>
                {(units || []).map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.name}
                  </option>
                ))}
              </Form.Select>
            </Col>

            {/* Batch / HSN */}
            <Col md={4}>
              <Form.Label>
                Batch No. <span className="text-danger"></span>
              </Form.Label>
              <Form.Control
                type="text"
                value={model.batchNo}
                onChange={(e) => setField("batchNo", e.target.value)}
                style={pink}
              />
            </Col>
            <Form.Control.Feedback type="invalid">
              {errs.batchNo}
            </Form.Control.Feedback>
            <Col md={4}>
              <Form.Label>HSN Code</Form.Label>
              <Form.Control
                type="text"
                disabled
                value={model.hsnCode}
                onChange={(e) => setField("hsnCode", e.target.value)}
                isInvalid={!!errs.hsnCode}
                style={pink}
                placeholder="4–8 digits"
              />
              <Form.Control.Feedback type="invalid">
                {errs.hsnCode}
              </Form.Control.Feedback>
            </Col>

            {/* Quantities */}
            <Col md={4}>
              <Form.Label>
                Total Quantity<span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="1"
                min="0"
                value={model.quantityTotal}
                onChange={(e) => setField("quantityTotal", e.target.value)}
                isInvalid={!!errs.quantityTotal}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.quantityTotal}
              </Form.Control.Feedback>
            </Col>
            <Col md={4}>
              <Form.Label>
                Min Quantity <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="1"
                min="0"
                value={model.minQuantity}
                onChange={(e) => setField("minQuantity", e.target.value)}
                isInvalid={!!errs.minQuantity}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.minQuantity}
              </Form.Control.Feedback>
            </Col>
            <Col md={4}>
              <Form.Label>
                Max Quantity <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="1"
                min="0"
                value={model.maxQuantity}
                onChange={(e) => setField("maxQuantity", e.target.value)}
                isInvalid={!!errs.maxQuantity}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.maxQuantity}
              </Form.Control.Feedback>
            </Col>

            {/* ================= PACKAGING / SHIPPING DETAILS ================= */}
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
                        disabled
                        min="0"
                        max="100"
                        value={model.gstSgstPercent}
                        onChange={(e) => handleGstChange(e.target.value)}
                        isInvalid={!!errs.gstSgstPercent}
                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.gstSgstPercent}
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
                        value={computedIgst}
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
                        isInvalid={!!errs.mrp}
                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.mrp}
                      </Form.Control.Feedback>
                    </Col>
          {/*
                   <Col md={4}>
                      <Form.Label>
                        MSP <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        min="0"
                        value={model.msp}
                        onChange={(e) => setField("msp", e.target.value)}
                        isInvalid={!!errs.msp}
                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.msp}
                      </Form.Control.Feedback>
                    </Col>
          */}
                    <Col md={4}>
                      <Form.Label>Discount %</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={model.discountPercent}
                        onChange={(e) =>
                          setField("discountPercent", e.target.value)
                        }
                        isInvalid={!!errs.discountPercent}
                        style={pink}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errs.discountPercent}
                      </Form.Control.Feedback>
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
                   <div className="text-muted">Price After GST</div>

                    <div className="fw-bold">₹ {priceBreakup.basePrice}</div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">SGST Amount</div>
                    <div className="fw-bold">₹ {priceBreakup.sgstAmount}</div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">CGST Amount</div>
                    <div className="fw-bold">₹ {priceBreakup.cgstAmount}</div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">IGST Amount</div>
                    <div className="fw-bold">₹ {priceBreakup.igstAmount}</div>
                  </Col>

                  <Col md={2}>
                    <div className="text-muted">Total GST</div>
                    <div className="fw-bold">
                      ₹ {priceBreakup.totalGstAmount}
                    </div>
                  </Col>

                  <Col md={12} className="text-end">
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

            {/* <Col md={4}>
              <Form.Label>Quantity Reserved</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0"
                value={model.quantityReserved}
                onChange={(e) => setField("quantityReserved", e.target.value)}
                isInvalid={!!errs.quantityReserved}
                style={pink}
              />
              <Form.Control.Feedback type="invalid">
                {errs.quantityReserved}
              </Form.Control.Feedback>
            </Col> */}
          </Row>

          {/* IMAGE UPLOAD AREA */}
          <hr className="mt-4" />
          <div className="mt-3">
            <h5 style={{ color: "#e91e63", fontWeight: "bold" }}>
              Product Images
            </h5>
            <div
              className="mb-3"
              style={{ fontSize: 12, color: "#d63384", opacity: 0.85 }}
            >
              Please upload images in JPG, JPEG, PNG, or WEBP format.
            </div>
            {errs.images && (
              <div className="text-danger mb-2" style={{ fontSize: 12 }}>
                {errs.images}
              </div>
            )}
            <Row className="g-4 mt-4">
              {images.map((img, i) => {
                const hasOriginal = !!originalImages[i];
                const disabled = hasOriginal && !replaceImage[i];

                return (
                  <Col md={2} key={i} className="text-center">
                    <div
                      style={imageBoxStyle(replaceImage[i], !!img, disabled)}
                    >
                      <input
                        type="file"
                        hidden
                        id={`img-${i}`}
                        disabled={disabled}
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
                              borderRadius: 8,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              color: "#d63384",
                              textAlign: "center",
                              fontSize: 12,
                              opacity: 0.85,
                            }}
                          >
                            <div style={{ fontSize: 24, marginBottom: 6 }}>
                              📷
                            </div>
                            Upload Image
                          </div>
                        )}
                      </label>
                    </div>

                    {/* Replace checkbox */}
                    {hasOriginal && (
                      <Form.Check
                        className="mt-2 small text-muted"
                        label="Replace image"
                        checked={replaceImage[i]}
                        onChange={() => toggleReplace(i)}
                      />
                    )}
                  </Col>
                );
              })}
            </Row>
          </div>

          <div className="d-flex gap-2 mt-4">
            <Button
              disabled={submitting}
              style={{ backgroundColor: "#ff66a3", border: "none" }}
              onClick={submit}
            >
              {submitting ? <Spinner size="sm" /> : "Save Inventory"}
            </Button>
            <Button
              variant="outline-secondary"
              onClick={() => navigate("/admin/addinventory")}
            >
              Cancel
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}
