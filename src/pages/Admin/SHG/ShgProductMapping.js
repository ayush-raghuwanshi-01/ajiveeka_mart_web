import React, { useEffect, useState, useContext, useMemo } from "react";
// import axios from "axios";
import { AuthContext } from "../../../context/AuthContext";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Table,
} from "react-bootstrap";
import { FaPlus, FaTrash } from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../../../services/api";
import Swal from "sweetalert2";
import { QUANTITY_2DP_REGEX } from "../../../utils/validationConstants";
const IMAGE_FALLBACK = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/bmp"];
const MAX = {
  attrKey: 50,
  attrValue: 200,
  description: 500,
  metaTag: 100,
};
// ======================================================================
// AXIOS INSTANCE  (BASE URL FROM .env)
// ======================================================================

// ----------------------------------------------------------------------
// Small helper: extract plain group code from "Name [12345]" or "[12345]" or "12345"
// ----------------------------------------------------------------------
const extractPlainCode = (value) => {
  if (!value) return "";
  const str = String(value).trim();
  const match = str.match(/\[(\d+)\]/);
  if (match) return match[1];
  const onlyDigits = str.replace(/[^\d]/g, "");
  return onlyDigits || str;
};

// ======================================================================
// MAIN COMPONENT
// ======================================================================

export default function SHGProductMapping() {
  const { user } = useContext(AuthContext); // { username: "SHGxxxxx", ... }

  // detect SHG login
  const isSHGUser = useMemo(
    () => !!user?.username && user.username.toUpperCase().startsWith("SHG"),
    [user],
  );

  // ------------ BASIC STATE ------------
  const [loading, setLoading] = useState(false);

  // entityType (1=PG, 2=FPO, 3=SHG)
  const [entityType, setEntityType] = useState(isSHGUser ? "3" : "");
  const [searchGroupText, setSearchGroupText] = useState("");
  const [groupSuggestions, setGroupSuggestions] = useState([]);

  // Entity Details + Members (normalized)
  const [shgDetails, setShgDetails] = useState(null);
  const [members, setMembers] = useState([]);

  // Category / Subcategory / Product
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [subcategories, setSubcategories] = useState([]);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState("");
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");

  // Units
  const [units, setUnits] = useState([]);
  const [productUnit, setProductUnit] = useState("");

  // Product Details
  const [attributes, setAttributes] = useState([{ key: "", value: "" }]);
  const [productDescription, setProductDescription] = useState("");
  const [metaTag, setMetaTag] = useState("");
  const [productMRP, setProductMRP] = useState("");
  const [productMSP, setProductMSP] = useState("");
  const [availableQuantity, setAvailableQuantity] = useState("");
  //const [notificationMobileNo, setNotificationMobileNo] = useState("");

  // Images (5 slots)
  const [images, setImages] = useState([null, null, null, null, null]);

  // ======================================================================
  // HELPERS
  // ======================================================================

  const getPlainShgCodeFromUser = () => {
    if (!user?.username) return "";
    // SHG116420 -> 116420
    return user.username.replace(/SHG/i, "").trim();
  };

  // ======================================================================
  // LOAD ON PAGE MOUNT (AFTER LOGIN)
  // ======================================================================
  useEffect(() => {
    console.log("Logged-in user from AuthContext:", user);
  }, [user]);

  useEffect(() => {
    if (user?.username) {
      // SHG login => directly load its own details
      if (isSHGUser) {
        loadSelfSHGDetails();
      }
      loadCategories();
      loadUnits();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isSHGUser]);

  // -----------------------------------------------------
  // LOAD SHG / PG / FPO DETAILS (COMMON)
  // -----------------------------------------------------
  /* const loadEntityDetails = async (et, rawCodeOrLabel) => {
    try {
      const plain = extractPlainCode(rawCodeOrLabel);
      if (!plain) {
        toast.error("Please enter valid group code / name.");
        //   alert("Please enter valid group code / name.");
        return;
      }

      const resp = await api.get("/department/fetchSHGDetails", {
        params: {
          entityType: et,
          shgGroupCode: plain, // backend old naming; works for SHG and likely PG/FPO
        },
      });

      const data = resp.data;
      if (!data) {
        toast.error("No details found for given entity.");
        //alert("No details found for given entity.");
        setShgDetails(null);
        setMembers([]);
        return;
      }

      setShgDetails(data);

      // members list only for SHG-type data (old UI had members only for SHG)
      const listMembers = data.listSrlmSHGMember || [];
      setMembers(
        (listMembers || []).map((m) => ({
          ...m,
          isProductCreator: m.isProductCreator || false,
        })),
      );
    } catch (err) {
      console.error("Error loading entity details", err);
      toast.error("Error loading entity details.");
      //  alert("Error loading entity details.");
      setShgDetails(null);
      setMembers([]);
    }
  };*/
  // LOAD SHG / PG / FPO DETAILS (COMMON)
  // -----------------------------------------------------
  const loadEntityDetails = async (et, rawCodeOrLabel) => {
    try {
      const plain = extractPlainCode(rawCodeOrLabel);
      if (!plain) {
        toast.error("Please enter valid group code / name.");
        return;
      }

      const resp = await api.get("/department/fetchSHGDetails", {
        params: {
          entityType: et,
          shgGroupCode: plain, // backend old naming; works for SHG and likely PG/FPO
        },
      });

      const { unwrapApiResponse } = await import("../../../utils/apiResponse");
      let data = null;
      try {
        data = unwrapApiResponse(resp.data);
      } catch {
        data = null;
      }
      if (!data) {
        toast.error("No details found for given entity.");
        setShgDetails(null);
        setMembers([]);
        return;
      }

      //  Check for permission denied response
      if (data.isData === "NA") {
        toast.error(
          data.errorMessage || "You do not have permission to view this SHG.",
        );
        setShgDetails(null);
        setMembers([]);
        return;
      }

      //  Allowed — set SHG details and members
      setShgDetails(data);

      const listMembers = data.listSrlmSHGMember || [];
      setMembers(
        listMembers.map((m) => ({
          ...m,
          isProductCreator: m.isProductCreator || false,
        })),
      );
    } catch (err) {
      console.error("Error loading entity details", err);
      toast.error("Error loading entity details.");
      setShgDetails(null);
      setMembers([]);
    }
  };

  // SHG self login – auto binding
  const loadSelfSHGDetails = async () => {
    const plain = getPlainShgCodeFromUser();
    if (!plain) return;
    await loadEntityDetails("3", plain);
  };

  // -----------------------------------------------------
  // TYPEAHEAD-LIKE SUGGESTIONS FOR DEPARTMENT USER
  // -----------------------------------------------------
  useEffect(() => {
    if (isSHGUser) return; // SHG self user doesn't need suggestions
    const q = searchGroupText.trim();
    if (q.length < 3) {
      setGroupSuggestions([]);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const resp = await api.get(
          "/department/fetchSHGByNameOrCodeForProductMapping",
          {
            params: { query: q },
          },
        );
        if (!cancelled) {
          const { unwrapApiResponse } = await import("../../../utils/apiResponse");
          // dual-read: envelope.data[] or legacy bare array
          let list = [];
          try {
            const payload = unwrapApiResponse(resp.data);
            list = Array.isArray(payload) ? payload : Array.isArray(resp.data) ? resp.data : [];
          } catch {
            list = Array.isArray(resp.data) ? resp.data : [];
          }
          setGroupSuggestions(list);
        }
      } catch (e) {
        console.error("Error fetching group suggestions", e);
        if (!cancelled) setGroupSuggestions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [searchGroupText, isSHGUser]);

  // -----------------------------------------------------
  // CATEGORIES (WITH CHILD = SUBCATEGORIES)
  // -----------------------------------------------------
  const loadCategories = async () => {
    try {
      const resp = await api.get("/mpmart/fetchCategoriesWithChild");
      const { unwrapApiResponse } = await import("../../../utils/apiResponse");
      let payload = null;
      try {
        payload = unwrapApiResponse(resp.data);
      } catch {
        payload = resp.data?.data ?? resp.data;
      }
      setCategories(Array.isArray(payload) ? payload : []);
    } catch (err) {
      console.error("Error loading categories", err);
      toast.error("Problem while loading categories.");
      //alert("Categories load karte waqt problem aayi.");
    }
  };

  const handleCategoryChange = (e) => {
    const catId = e.target.value;
    setSelectedCategoryId(catId);
    setSelectedSubCategoryId("");
    setSelectedProductId("");
    setProducts([]);

    const cat = (categories || []).find((c) => String(c.id) === String(catId));
    setSubcategories(cat?.childList || []);
  };

  const handleSubCategoryChange = async (e) => {
    const subId = e.target.value;
    setSelectedSubCategoryId(subId);
    setSelectedProductId("");
    setProducts([]);

    if (!subId) return;
    try {
      // For SHG login, we use its own SHG code; for dept, from selected entity details
      const codeForProduct =
        shgDetails?.shgGroupCode ||
        shgDetails?.fpoGroupCode ||
        shgDetails?.pgGroupCode ||
        getPlainShgCodeFromUser();

      if (!codeForProduct) {
        toast.error("Please select entity / SHG first.");
        //   alert("Please select entity / SHG first.");
        return;
      }

      const resp = await api.get("/mpmart/fetchProductListByCategoryId", {
        params: {
          categoryId: subId, // sub-category id
          shgGroupCode: codeForProduct,
        },
      });

      const { unwrapApiResponse } = await import("../../../utils/apiResponse");
      let list = [];
      try {
        const payload = unwrapApiResponse(resp.data);
        list = Array.isArray(payload) ? payload : [];
      } catch {
        list = Array.isArray(resp.data?.data)
          ? resp.data.data
          : Array.isArray(resp.data)
            ? resp.data
            : [];
      }
      setProducts(list);
    } catch (err) {
      console.error("Error loading products", err);
      toast.error("Error loading products.");
      // alert("Error loading products.");
    }
  };

  const checkDuplicateProduct = async (productId) => {
    if (!productId || !selectedSubCategoryId || !shgDetails) return;

    try {
      const resp = await api.post(
        "/mpmart/checkIfProductExist",

        {
          shgGroupCode: shgDetails.shgGroupCode,
          categoryId: selectedCategoryId,
          subCategoryId: selectedSubCategoryId,
          productId: productId,
        },
      );

      // dual-read: envelope data (0|1) or legacy bare Long
      let flag = null;
      try {
        const { unwrapApiResponse } = await import("../../../utils/apiResponse");
        if (typeof resp.data === "number") {
          flag = resp.data;
        } else if (resp.data && typeof resp.data === "object" && "status" in resp.data) {
          flag = unwrapApiResponse(resp.data);
        } else {
          flag = resp.data;
        }
      } catch {
        flag = resp.data?.data ?? resp.data;
      }
      if (flag === 1 || flag === "1") {
        toast.error("This product already mapped");
        setSelectedProductId("");
      }
    } catch (error) {
      console.error(error);
    }
  };
  // -----------------------------------------------------
  // UNITS
  // -----------------------------------------------------
  const loadUnits = async () => {
    try {
      const resp = await api.get("/department/fetchUnits");
      const { unwrapApiResponse } = await import("../../../utils/apiResponse");
      const units = unwrapApiResponse(resp.data);
      setUnits(Array.isArray(units) ? units : []);
    } catch (err) {
      console.error("Error loading units", err);
    }
  };

  // -----------------------------------------------------
  // MEMBER SELECT / DESELECT
  // -----------------------------------------------------
  const toggleMember = (index) => {
    const updated = [...members];
    updated[index].isProductCreator = !updated[index].isProductCreator;
    setMembers(updated);
  };

  // -----------------------------------------------------
  // ATTRIBUTES (MAX 10 PAIRS)
  // -----------------------------------------------------
  const addAttribute = () => {
    if (attributes.length >= 10) {
      toast.error("You can add a maximum of 10 attributes only.");
      //  alert("Maximum 10 attributes hi add kar sakte hain.");
      return;
    }
    setAttributes([...attributes, { key: "", value: "" }]);
  };

  const handleAttributeChange = (index, field, value) => {
    const updated = [...attributes];
    updated[index][field] = value;
    setAttributes(updated);
  };

  const removeAttribute = (index) => {
    const updated = attributes.filter((_, i) => i !== index);
    setAttributes(updated);
  };

  // -----------------------------------------------------
  // IMAGE UPLOAD (MAX 5)
  // -----------------------------------------------------
  const handleImageUpload = (e, index) => {
    const file = e.target.files[0];
    if (!file) return;

    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(`Image ${index + 1} size is more than 2 MB.`);
      //alert(`Image ${index + 1} size is more than 2 MB.`);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error(
        `Image ${index + 1} format is incorrect. Please upload only jpg, jpeg, png, bmp.`,
      );
      // alert(
      //   `Image ${index + 1} format is incorrect. Please upload only jpg, jpeg, png, bmp.`
      // );
      return;
    }

    const updated = [...images];
    updated[index] = {
      file,
      preview: URL.createObjectURL(file),
    };
    setImages(updated);
  };

  // -----------------------------------------------------
  // SUBMIT PRODUCT MAPPING
  // -----------------------------------------------------
  const handleSubmit = async () => {
    try {
      for (let i = 0; i < attributes.length; i++) {
        const key = attributes[i].key?.trim();
        const value = attributes[i].value?.trim();
        if (!key || !value) {
          toast.error(`Attribute and Value fields are mandatory.`);
          return;
        }
      }

      if (!shgDetails) {
        toast.error("Please select / load entity details first.");
        //alert("Please select / load entity details first.");

        return;
      }
      if (!shgDetails) {
        //  alert("Please select / load entity details first.");
        return;
      }

      if (!productDescription.trim()) {
        toast.error("Product Description is mandatory.");
        return;
      }

      const qty = Number(availableQuantity);
      if (!availableQuantity || isNaN(qty) || qty <= 0) {
        toast.error("Available Quantity must be greater than 0.");
        return;
      }
      if (!QUANTITY_2DP_REGEX.test(String(availableQuantity).trim())) {
        toast.error("Available Quantity can have at most 2 decimal places.");
        return;
      }
      const selectedMembers = members.filter((m) => m.isProductCreator);
      // Old page had "*Please select atleast 1 member" only for SHG
      if ((entityType === "3" || isSHGUser) && selectedMembers.length === 0) {
        toast.error("Please select at least one member as Product Creator.");
        //alert("Please select at least one member as Product Creator.");
        return;
      }

      if (!selectedCategoryId || !selectedSubCategoryId || !selectedProductId) {
        toast.error("Please select Category, Subcategory and Product.");
        //  alert("Please select Category, Subcategory and Product.");
        return;
      }

      if (!productMRP) {
        toast.error("Please enter Product MRP.");
        //  alert("Please enter Product MRP.");
        return;
      }
      if (!(Number(productMRP) > 0)) {
        toast.error("Product MRP must be greater than 0.");
        return;
      }
      // if (!productMSP) {
      //   toast.error("Please enter Product MSP.");
      //   //  alert("Please enter Product MSP.");
      //   return;
      // }

      if (entityType === "3" || isSHGUser) {
        const mrp = Number(productMRP);
        const msp = Number(productMSP);

        // if (msp < 1) {
        //   toast.error("Product MSP cannot be less than 1");
        //   return;
        // }
        if (mrp < 1) {
          toast.error("Product MRP cannot be less than 1");
          return;
        }
        // if (msp > mrp) {
        //   toast.error("Product MRP should be greater than MSP.");
        //   // alert("Product MRP should be greater than MSP.");
        //   return;
        // }
      }

      if (!productUnit) {
        toast.error("Please select Unit.");
        // alert("Please select Unit.");
        return;
      }

      // Notification Mobile No validation
      // if (notificationMobileNo) {
      //   const mobileRegex = /^[6-9]\d{9}$/;
      //   if (!mobileRegex.test(notificationMobileNo)) {
      //     toast.error(
      //       "Please enter a valid 10 digit mobile number starting with 6-9.",
      //     );
      //     // alert("Please enter a valid 10 digit mobile number starting with 6-9.");
      //     return;
      //   }
      // }

      const anyImage = images.some((img) => img && img.file);
      if (!anyImage) {
        toast.error("Please upload at least one image (jpg, jpeg, png, bmp).");
        //alert("Please upload at least one image (jpg, jpeg, png, bmp).");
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

      setLoading(true);

      const fd = new FormData();

      // entityType – SHG self login -> 3, dept user -> selected dropdown
      const effectiveEntityType = entityType || (isSHGUser ? "3" : "");
      fd.append("entityType", effectiveEntityType);

      // ********** SHG / FPO / PG groupCode in same format as old page **********
      const code =
        shgDetails?.shgGroupCode ||
        shgDetails?.fpoGroupCode ||
        shgDetails?.pgGroupCode ||
        getPlainShgCodeFromUser();
      const name =
        shgDetails?.groupName ||
        shgDetails?.fpoName ||
        shgDetails?.pgName ||
        "";
      if (code) {
        const displayVal = name ? `${name} [${code}]` : `[${code}]`;
        fd.append("shgGroupCode", displayVal);
      }
      // *************************************************************************

      fd.append("categoryId", selectedCategoryId);
      fd.append("subCategoryId", selectedSubCategoryId);
      fd.append("productId", selectedProductId);

      const maxAttr = 10;
      for (let i = 0; i < maxAttr; i++) {
        const row = attributes[i];
        const keyField = `attribute${i + 1}`;
        const valField = `attributeValue${i + 1}`;
        if (row?.key) fd.append(keyField, row.key);
        if (row?.value) fd.append(valField, row.value);
      }

      if (availableQuantity) fd.append("availableQuantity", availableQuantity);
      if (productDescription)
        fd.append("productDescription", productDescription);
      if (metaTag) fd.append("productMetaTag", metaTag);
      if (productMRP) fd.append("productMRP", productMRP);
      if (productMSP) fd.append("productMSP", productMSP);
      if (productUnit) fd.append("productUnit", productUnit);
      // if (notificationMobileNo)
      //   fd.append("notificationMobileNo", notificationMobileNo);

      if (selectedMembers.length > 0) {
        const memberStr =
          selectedMembers.map((m) => m.shgMemberCode).join("#") + "#";
        fd.append("productCreators", memberStr);
      }

      images.forEach((img, index) => {
        if (img?.file) {
          fd.append(`img${index + 1}`, img.file);
        }
      });

      const resp = await api.post("/department/submitProductMapping", fd, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const { normalizeMutationResponse } = await import(
        "../../../utils/apiResponse"
      );
      const mutationResult = normalizeMutationResponse(resp.data);
      if (!mutationResult.ok) {
        toast.error(mutationResult.message);
      } else {
        toast.success(
          mutationResult.message || "Product Mapping Created Successfully.",
        );
        resetFormAfterSave();
      }
    } catch (err) {
      console.error("Error submitting product mapping", err);
      alert(
        "There is some problem while processing your request, Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  };

  const resetFormAfterSave = () => {
    setSelectedCategoryId("");
    setSelectedSubCategoryId("");
    setSelectedProductId("");
    setSubcategories([]);
    setProducts([]);
    setAttributes([{ key: "", value: "" }]);
    setProductDescription("");
    setMetaTag("");
    setProductMRP("");
    setProductMSP("");
    setProductUnit("");
    setAvailableQuantity("");
   // setNotificationMobileNo("");
    setImages([null, null, null, null, null]);
    setMembers(
      (members || []).map((m) => ({
        ...m,
        isProductCreator: false,
      })),
    );
    if (!isSHGUser) {
      setShgDetails(null);
      setSearchGroupText("");
      setEntityType("");
    }
  };

  // ======================================================================
  // UI
  // ======================================================================

  const totalMembers = members?.length || 0;
  const districtName =
    shgDetails?.location?.district?.demoGraphyNameEnglish || "";
  const blockName = shgDetails?.location?.block?.demoGraphyNameEnglish || "";
  const plainShgCode = getPlainShgCodeFromUser();

  // group code display (for SHG login)
  const groupCodeDisplay =
    shgDetails?.shgGroupCode || plainShgCode || searchGroupText || "";

  return (
    <div style={{ background: "#fff", minHeight: "100vh", padding: "20px" }}>
      <Container>
        {/* ALERT BAR */}
        <Card
          className="mb-3"
          style={{
            background: "#fff8e5",
            borderLeft: "5px solid #f4b400",
          }}
        >
          <Card.Body
            className="p-2"
            style={{ color: "#9a6a00", fontWeight: 600 }}
          >
            केवल वही समूह (POP/POI/SHG) खोज में उपलब्ध होंगे, जिन्होंने अपना
            पंजीकरण पूर्ण कर लिया है।
          </Card.Body>
        </Card>

        {/* ENTITY TYPE + SEARCH SECTION */}
        <Card
          className="p-3 mb-4"
          style={{ borderRadius: "10px", border: "1px solid #e6e6e6" }}
        >
          <Row>
            {/* Select Group Type */}
            <Col md={4}>
              <Form.Label>Select Group Type:</Form.Label>
              {isSHGUser ? (
                <Form.Select value="3" disabled>
                  <option value="3">SHG - Self Help Groups</option>
                </Form.Select>
              ) : (
                <Form.Select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value)}
                >
                  <option value="">Select Entity Type</option>
                  <option value="1">PG - Producer Groups</option>
                  <option value="2">FPO - Farmer Producer Organizations</option>
                  <option value="3">SHG - Self Helping Groups</option>
                </Form.Select>
              )}
            </Col>

            {/* Search & Select Group */}
            <Col md={5}>
              <Form.Label>Search & Select Group:</Form.Label>
              {isSHGUser ? (
                <Form.Control
                  placeholder="SHG Group Code"
                  value={groupCodeDisplay}
                  disabled
                />
              ) : (
                <>
                  <Form.Control
                    list="group-suggestions"
                    placeholder="Type SHG/PG/FPO name or code"
                    value={searchGroupText}
                    onChange={(e) => setSearchGroupText(e.target.value)}
                  />
                  <datalist id="group-suggestions">
                    {groupSuggestions.map((s, idx) => (
                      <option key={idx} value={s} />
                    ))}
                  </datalist>
                </>
              )}
            </Col>

            {/* Search Button */}
            <Col md={3} className="d-flex align-items-end">
              <Button
                style={{ background: "#0d6efd" }}
                disabled={isSHGUser}
                onClick={() => {
                  if (isSHGUser) return;
                  if (!entityType) {
                    toast.error("Please select Entity Type.");
                    //  alert("Please select Entity Type.");
                    return;
                  }
                  if (!searchGroupText.trim()) {
                    toast.error("Please enter Group Name / Code.");
                    // alert("Please enter Group Name / Code.");
                    return;
                  }
                  loadEntityDetails(entityType, searchGroupText);
                }}
              >
                {isSHGUser
                  ? "Search Group (Disabled for SHG login)"
                  : "Search Group"}
              </Button>
            </Col>
          </Row>
        </Card>

        {/* ENTITY DETAILS */}
        {shgDetails && (
          <Card
            className="p-3 mb-4"
            style={{
              borderLeft: "5px solid #ff9800",
              background: "#fff4e5",
            }}
          >
            <h5 className="mb-3" style={{ fontWeight: 700 }}>
              {entityType === "1"
                ? "Producer Group Details"
                : entityType === "2"
                  ? "FPO Details"
                  : "Self Help Group Details"}
            </h5>

            <Row>
              <Col md={4}>
                <strong>Group Code:</strong>{" "}
                {shgDetails.shgGroupCode ||
                  shgDetails.fpoGroupCode ||
                  shgDetails.pgGroupCode ||
                  "-"}
              </Col>
              <Col md={4}>
                <strong>Group Name:</strong>{" "}
                {shgDetails.groupName ||
                  shgDetails.fpoName ||
                  shgDetails.pgName ||
                  "-"}
              </Col>
              <Col md={4}>
                <strong>Department / Scheme:</strong>{" "}
                {shgDetails.subDepartmentBean?.subDepartmentNameEnglish ||
                  "MPSRLM"}
              </Col>
              <Col md={4} className="mt-2">
                <strong>Total Members:</strong> {totalMembers}
              </Col>
              <Col md={8} className="mt-2">
                <strong>Address:</strong>{" "}
                {[blockName, districtName].filter(Boolean).join(", ")}
              </Col>
            </Row>
          </Card>
        )}

        {/* MEMBER LIST (only meaningful for SHG) */}
        {shgDetails && (
          <Card className="mb-4" style={{ borderTop: "5px solid #ff9800" }}>
            <Card.Body>
              <h5 className="fw-bold mb-3">Member Details</h5>
              {(entityType === "3" || isSHGUser) && (
                <p className="text-danger">
                  *Please select at least one member as Product Creator.
                </p>
              )}
              <Table bordered hover size="sm">
                <thead style={{ background: "#e3f2fd" }}>
                  <tr>
                    <th></th>
                    <th>Member Code</th>
                    <th>Member Name</th>
                    {/* <th>Belonging Name</th> */}
                    <th>Gender</th>
                    <th>Social Category</th>
                    {/* <th>Religion</th> */}
                    <th>Leader</th>
                  </tr>
                </thead>
                <tbody>
                  {(members || []).length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center">
                        No members available.
                      </td>
                    </tr>
                  ) : (
                    members.map((m, index) => (
                      <tr key={index}>
                        <td>
                          <Form.Check
                            checked={m.isProductCreator || false}
                            onChange={() => toggleMember(index)}
                          />
                        </td>
                        <td>{m.shgMemberCode}</td>
                        <td>{m.memberName}</td>
                        {/* <td>{m.belongingName}</td> */}
                        <td>{m.gender}</td>
                        <td>{m.socialCategory}</td>
                        {/* <td>{m.religion}</td> */}
                        <td>{m.leader}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        )}

        {/* CATEGORY / SUBCATEGORY / PRODUCT */}
        {shgDetails && (
          <Card className="p-3 mb-4" style={{ background: "#f8f9fa" }}>
            <Row>
              <Col md={4}>
                <Form.Label>
                  Select Category <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={selectedCategoryId}
                  onChange={handleCategoryChange}
                >
                  <option value="">Select Category</option>
                  {(categories || [])
                    .filter((c) => c.isEnabled === "Active")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.categoryName}
                      </option>
                    ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>
                  Select Sub Category <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={selectedSubCategoryId}
                  onChange={handleSubCategoryChange}
                  disabled={!selectedCategoryId}
                >
                  <option value="">Select Sub Category</option>
                  {(subcategories || []).map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.categoryName}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>
                  Select Product <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={selectedProductId}
                  onChange={(e) => {
                    const productId = e.target.value;
                    setSelectedProductId(productId);
                    checkDuplicateProduct(productId);
                  }}
                  disabled={!selectedSubCategoryId}
                >
                  <option value="">Select Product</option>
                  {(products || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName}
                    </option>
                  ))}
                </Form.Select>
              </Col>
            </Row>
          </Card>
        )}

        {/* PRODUCT DETAILS + ATTRIBUTES */}
        {shgDetails && (
          <Card className="mb-4" style={{ borderTop: "5px solid #17a2b8" }}>
            <Card.Body>
              <h5 className="fw-bold mb-3" style={{ color: "#17a2b8" }}>
                Add Product Details
              </h5>

              {attributes.map((row, index) => (
                <Row key={index} className="mb-2">
                  <Col md={4}>
                    <Form.Label>
                      Attribute <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      placeholder="Attribute"
                      value={row.key}
                      maxLength={MAX.attrKey}
                      onChange={(e) =>
                        handleAttributeChange(index, "key", e.target.value)
                      }
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label>
                      Value <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      placeholder="Value"
                      value={row.value}
                      maxLength={MAX.attrValue}
                      onChange={(e) =>
                        handleAttributeChange(index, "value", e.target.value)
                      }
                    />
                  </Col>
                  <Col md={2} className="text-end">
                    {index === 0 ? (
                      <Button
                        style={{ background: "#17a2b8", border: "none" }}
                        onClick={addAttribute}
                      >
                        <FaPlus />
                      </Button>
                    ) : (
                      <Button
                        style={{ background: "red", border: "none" }}
                        onClick={() => removeAttribute(index)}
                      >
                        <FaTrash />
                      </Button>
                    )}
                  </Col>
                </Row>
              ))}

              <Row className="mt-3">
                <Col md={6}>
                  <Form.Label>
                    Product Description <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={productDescription}
                    maxLength={MAX.description}
                    onChange={(e) => setProductDescription(e.target.value)}
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>Meta Tag</Form.Label>
                  <Form.Control
                    value={metaTag}
                    maxLength={MAX.metaTag}
                    onChange={(e) => setMetaTag(e.target.value)}
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>
                    Actual Price <span className="text-danger">*</span>
                  </Form.Label>

                  <Form.Control
                    type="number"
                    value={productMRP}
                    onChange={(e) => setProductMRP(e.target.value)}
                  />
                </Col>
              </Row>

              <Row className="mt-3">
                {/* <Col md={3}>
                  <Form.Label>
                    Product MSP <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    value={productMSP}
                    onChange={(e) => setProductMSP(e.target.value)}
                  />
                </Col> */}
                <Col md={3}>
                  <Form.Label>
                    Select Unit <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={productUnit}
                    onChange={(e) => setProductUnit(e.target.value)}
                  >
                    <option value="">Select Unit</option>
                    {(units || []).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label>
                    Available Quantity in Stock{" "}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    required
                    value={availableQuantity}
                    onChange={(e) => setAvailableQuantity(e.target.value)}
                  />
                </Col>
                {/* <Col md={3}>
                  <Form.Label>Seller Mobile Number  <span className="text-danger">*</span></Form.Label>
                 <Form.Control
  type="tel"
  placeholder="Enter 10 digit mobile number"
  value={notificationMobileNo}
  maxLength={10}
  onChange={(e) => {
    const value = e.target.value.replace(/\D/g, ""); // only digits
    setNotificationMobileNo(value);
  }}
/>

                </Col> */}
                {/* <Col md={3}>
                  <Form.Label>
                    Seller Mobile Number <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    required
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={10}
                    value={notificationMobileNo}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, ""); // remove non-digits
                      if (value.length <= 10) {
                        setNotificationMobileNo(value);
                      }
                    }}
                    placeholder="Enter 10-digit mobile number"
                  />
                </Col> */}
              </Row>
            </Card.Body>
          </Card>
        )}

        {/* IMAGE UPLOAD */}
        {shgDetails && (
          <Card className="mb-4" style={{ borderTop: "5px solid #e91e63" }}>
            <Card.Body>
              <h5 className="fw-bold mb-3" style={{ color: "#e91e63" }}>
                Upload Photos
              </h5>
              <p className="text-danger">
                *Please upload at least one image (jpg, jpeg, png, bmp).
              </p>
              <Row>
                {images.map((img, index) => (
                  <Col key={index} md={2} className="text-center mb-3">
                    <label style={{ cursor: "pointer" }}>
                      <div
                        style={{
                          border: "2px dashed #e91e63",
                          borderRadius: "10px",
                          padding: "20px",
                          background: "#fff",
                        }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => handleImageUpload(e, index)}
                        />
                        {img ? (
                          <img
                            src={img.preview}
                            width="80"
                            height="80"
                            style={{
                              objectFit: "cover",
                              borderRadius: "10px",
                            }}
                            alt={`img-${index + 1}`}
                          />
                        ) : (
                          <>
                            <img
                              src={IMAGE_FALLBACK}
                              width="40"
                              alt="upload"
                            />
                            <p className="mt-2">Image {index + 1}</p>
                          </>
                        )}
                      </div>
                    </label>
                  </Col>
                ))}
              </Row>
              <div className="text-center mt-4">
                <Button
                  style={{
                    background: "#28a745",
                    border: "none",
                    padding: "10px 30px",
                  }}
                  onClick={handleSubmit}
                  disabled={loading || !shgDetails}
                >
                  {loading ? "Please wait..." : "Save Product Details"}
                </Button>
              </div>
            </Card.Body>
          </Card>
        )}
      </Container>
    </div>
  );
}
