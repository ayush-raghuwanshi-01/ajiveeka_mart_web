import React, { useEffect, useMemo, useState } from "react";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import api from "../../../services/api";
import { useNavigate } from "react-router-dom";
import { toast } from 'react-toastify';
import Swal from "sweetalert2";
import { INDIAN_MOBILE_REGEX } from "../../../utils/validationConstants";

// ====== API BASE URL (from .env) ======
const API_BASE_URL = process.env.REACT_APP_API_URL;
const BASE_URL = process.env.REACT_APP_API_URL || "";
const IMAGE_FALLBACK = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;

const imageRefError = (v) => {
  const val = String(v ?? "").trim();
  if (!val) return "";
  if (/\s/.test(val)) return "must not contain spaces";
  if (/^(javascript|data):/i.test(val)) return "is not a valid reference";
  if (val.length > 300) return "is too long (max 300 characters)";
  return "";
};

// ====== STATUS MAPPING ======

const ALL_STATUS = [
  { statusCode: "0", statusLabel: "Pending at Block" },
  { statusCode: "1", statusLabel: "Rejected by Block" },
  { statusCode: "2", statusLabel: "Approved by Block / Pending at District" },
  { statusCode: "3", statusLabel: "Rejected at District" },
  { statusCode: "4", statusLabel: "Approved by District / Pending at State" },
  { statusCode: "5", statusLabel: "Rejected at State" },
  { statusCode: "6", statusLabel: "Approved by State" },
  { statusCode: "7", statusLabel: "Published" },
  { statusCode: "8", statusLabel: "Unpublished" },
];

// backend sort fields
const SORT_FIELD_MAP = {
  district: "shgDistrict",
  block: "shgblock",
  groupCode: "shgCode",
  groupName: "shgname",
  entityType: "supplierEntityType",
  categoryName: "categoryName",
  productName: "productName",
  description: "description",
  priceMRP: "priceMRP",
  priceMSP: "priceMSP",
  mobileNo: "notificationMobileNo",
  totalMember: "totalMember",
  addedBy: "addedBy",
  dateOfCreation: "createdDate",
  status: "statusCode",
};

// const mapStatus = (code) => {
//   const c = code == null ? "0" : String(code);
//   return STATUS_LABELS[c] || "Pending";
// };

// export const mapStatus = (status) => {
//   const code = status === null || status === undefined ? "0" : String(status);
//   return STATUS_LABELS[code] || "Unknown Status";
// };
const InfoItem = ({ label, value }) => {
  if (!value || value === "null" || value.trim?.() === "") return null;

  return (
    <div className="col-md-6">
      <div className="info-item">
        <label className="info-label">{label}</label>
        <div className="info-value">{value}</div>
      </div>
    </div>
  );
};
const mapEntityType = (code) => {
  const c = Number(code);
  if (c === 1) return "PG";
  if (c === 2) return "FPO";
  if (c === 3) return "SHG";
  return "";
};


const SHGProductMappingApproval = () => {
  const navigate = useNavigate();


  const [backendStatusList, setBackendStatusList] = useState([]);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editRowData, setEditRowData] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  // Table data state
  const [rows, setRows] = useState([]);
  const [allRows, setAllRows] = useState([]);


  const [districtList, setDistrictList] = useState([]);
  const [blockList, setBlockList] = useState([]);



function getSafeDemography() {

  try {

    const raw = localStorage.getItem("demography");

    if (!raw) return null;

    const parsed = JSON.parse(raw);


    // return {

    //   demographyTypeName:

    //     typeof parsed.demographyTypeName === "string"
    //       ? parsed.demographyTypeName.replace(/[<>]/g, "")
    //       : "",


    //   demographyId:

    //     Number.isInteger(Number(parsed.demographyId))
    //       ? Number(parsed.demographyId)
    //       : null,

    // };
    return {
  demographyTypeName:
    typeof parsed.demographyTypeName === "string"
      ? parsed.demographyTypeName.replace(/[<>]/g, "")
      : "",

  demographyId:
    Number.isInteger(Number(parsed.demographyId))
      ? Number(parsed.demographyId)
      : null,

  demographyTypeId:
    Number.isInteger(Number(parsed.demographyTypeId))
      ? Number(parsed.demographyTypeId)
      : null,

  districtName:
    parsed.districtName || ""
};

  }

  catch {

    return null;

  }

}



const safeDemography = getSafeDemography();

const demographyType = safeDemography?.demographyTypeName;

const demographyDistrictId = safeDemography?.demographyId;

  const demographyTypeId = safeDemography?.demograpgyTypeId;

  const isAdmin = demographyTypeId === 1;


  // Search & filters
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(() => {
    if (demographyType === "District" && demographyDistrictId) {
      return {
        district: demographyDistrictId,
        localbody: "",
        block: "",
        status: "",
      };
    } else if (demographyType === "Block" && demographyDistrictId) {
      // Block user ke liye district or block dono fixed
      return {
        district: demographyDistrictId,
        localbody: "",
        block: safeDemography?.demographyId || "", // Block id same as demographyId?
        status: "",
      };
    } else {
      return {
        district: "",
        localbody: "",
        block: "",
        status: "",
      };
    }
  });


  // Sorting & pagination
  const [sortField, setSortField] = useState("dateOfCreation");
  const [sortOrder, setSortOrder] = useState("desc");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);

  // Action modal
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [activeRow, setActiveRow] = useState(null);
  const [decision, setDecision] = useState("");
  const [remark, setRemark] = useState("");

  // Members/modal
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);

  // Product details modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productHtml, setProductHtml] = useState("");
  const [productLoading, setProductLoading] = useState(false);


  const getTableFilters = () => {
    if (demographyType === "Block") {
      // filters state me district & block keys hata do
      const { district, block, ...rest } = filters;
      return {
        status: {
          ...tableFilters.status,
          value: filters.status || "",
        }
      };
    }
    return tableFilters;
  };

  // const getStatusOptionsByRole = (role) => {
  //   if (role === "Block") {
  //     return ["0", "1", "2"];
  //   }

  //   if (role === "District") {
  //     return ["2", "3", "4"];
  //   }

  //   if (role === "State") {
  //     return ["5", "6", "7", "8"];
  //   }

  //   return [];
  // };

  // const getStatusOptionsByRole = () => {
  //   return ["0", "1", "2", "3", "4", "5", "6", "7", "8"];
  // };




  const tableFilters = {
    ...(demographyType === "Block"
      ? {} // block user: no district, no block dropdown
      : demographyType === "District"
        ? {
          // district user: no district dropdown, but block dropdown available
          block: {
            label: "Block",
            type: "dropdown",
            value: filters.block || "",
            options: (blockList || []).map((b) => ({
              label: b.demoGraphyNameEnglish,
              value: b.demoGraphyId,
            })),
            onChange: (val) => {
              setFilters((prev) => ({
                ...prev,
                block: val,
              }));
            },
          },
        }
        : {
          // admin/other: district & block dropdown both available
          district: {
            label: "District",
            type: "dropdown",
            value: filters.district || "",
            options: (districtList || []).map((d) => ({
              label: d.demoGraphyNameEnglish,
              value: d.demoGraphyId,
            })),
            onChange: (val) => {
              setFilters((prev) => ({
                ...prev,
                district: val,
                block: "", // reset block on district change
              }));
            },
          },
          block: {
            label: "Block",
            type: "dropdown",
            value: filters.block || "",
            options: (blockList || []).map((b) => ({
              label: b.demoGraphyNameEnglish,
              value: b.demoGraphyId,
            })),
            onChange: (val) => {
              setFilters((prev) => ({
                ...prev,
                block: val,
              }));
            },
          },
        }),

    status: {
      label: "Status",
      type: "dropdown",
      value: filters.status || "",
      options: ALL_STATUS.map((s) => ({
        label: s.statusLabel,
        value: s.statusCode,
      })),
      onChange: (val) => {
        setFilters((prev) => ({
          ...prev,
          status: val,
        }));
      },
    },

  };


  // ===== HELPERS =====

  const isActionDisabled = (row, role) => {
    const status = String(row.rawStatus ?? row.status ?? "");

    /* ================= BLOCK ================= */
    if (role === "Block") {
      // Enable ONLY when Pending
      if (status !== "0") {
        return true;
      }
    }

    /* =============== DISTRICT ================ */
    if (role === "District") {
      // Enable ONLY when Approved by Block
      if (status !== "2") {
        return true;
      }
    }

    /* ================= STATE ================= */
    if (role === "State") {
      // Disable if rejected by state
      if (status === "5") {
        return true;
      }

      // Disable if already published or unpublished
      if (status === "7" || status === "8") {
        return true;
      }

      // Enable ONLY when approved by district OR approved by state
      if (status !== "4" && status !== "6") {
        return true;
      }
    }

    return false;
  };

  const isEditDisabled = (row, role) => {
    const status = String(row.rawStatus ?? "");

    // Nobody can edit after publish and unpublish
    if (status === "7" || status === "8") return true;


    // Block can edit only pending
    if (role === "Block") return status !== "0";

    // District can edit only block-approved
    if (role === "District") return status !== "2";

    // State can edit only district/state approved
    if (role === "State") return !(status === "4" || status === "6");

    return true;
  };



  const buildFetchParams = (start, length) => {

    const dispStatus = filters?.status || "";


    const sortKey = SORT_FIELD_MAP[sortField] || "id";

    return {
      searchBoxVal: search?.trim() || "",
      isStitchingUniform: "",
      dispStatus: dispStatus || "",

      district:
        demographyType === "District" || demographyType === "Block"
          ? demographyDistrictId
          : filters?.district || "",

      block:
        demographyType === "Block"
          ? safeDemography?.demographyId || ""
          : filters?.block || "",

      localbody: filters?.localbody || "",
      iDisplayLength: length,
      iDisplayStart: start,
      iSortCol_0: 0,
      sSortDir_0: sortOrder,
      mDataProp_0: sortKey,
 
      
    };
  };

  const mapServerRow = (bean, idx, offset = 0) => ({
    id: bean.id,
    sno: offset + idx + 1,
    district: bean.shgDistrict ?? "",
    block: bean.shgblock ?? "",
    groupCode: bean.shgCode ?? "",
    groupName: bean.shgname ?? "",
    entityType: mapEntityType(bean.supplierEntityType),
    supplierEntityType: bean.supplierEntityType,
    categoryName: bean.categoryName ?? "",
    productName: bean.productName ?? "",
   // description: bean.description ?? "",
    priceMRP: bean.priceMRP ?? "NA",
    priceMSP: bean.priceMSP ?? "NA",
    mobileNo: bean.notificationMobileNo ?? "NA",
    totalMember: bean.totalMember ?? "NA",
    addedBy: bean.addedBy ?? "",
    // dateOfCreation: bean.createdDate ?? "",
    dateOfCreation: bean.createdDate
      ? new Date(bean.createdDate).toLocaleDateString("en-GB")
      : "",
    rawStatus: bean.statusCode,
    status: bean.statusLabel,
    shgCodeRaw: bean.shgCode,

    //Without this mapping, DataTable ko data hi nahi milega
    remarkByBlock: bean.remarkByBlock ?? "",
    remarkByDistrict: bean.remarkByDistrict ?? "",
    remarkByState: bean.remarkByState ?? "",

  });

  // ===== DATA FETCH =====

  const fetchData = async (page = currentPage, size = pageSize) => {
    setLoading(true);
    try {
      const start = (page - 1) * size;
      const params = buildFetchParams(start, size);

      const res = await api.get("/department/fetchSRLMSHGsProductList", {
        params,
      });

      const { unwrapDataTable } = await import("../../../utils/apiResponse");
      const { iTotalRecords, aaData } = unwrapDataTable(res.data);
      const list = aaData || [];

      const uniqueStatuses = Array.from(
        new Map(
          (aaData || []).map(s => [s.statusCode, {
            statusCode: s.statusCode,
            statusLabel: s.statusLabel
          }])
        ).values()
      );

      setBackendStatusList(uniqueStatuses);


      const mapped = list.map((bean, idx) => mapServerRow(bean, idx, start));
      setRows(mapped);
      setTotalRecords(iTotalRecords ?? mapped.length);
    } catch (err) {
      console.error("Error fetching SHG product list", err);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = async (row) => {
    if (!row?.id) return;

    setEditLoading(true);
    setEditModalOpen(true);

    try {

      const res = await api.get(`/department/productDetailss/${row.id}`);
      const { unwrapApiResponse } = await import("../../../utils/apiResponse");
      setEditRowData(unwrapApiResponse(res.data));
    } catch (error) {
      console.error("Failed to fetch product for editing", error);
      setEditRowData(null);
    } finally {
      setEditLoading(false);
    }
  };


  const handleEditChange = (e) => {
    const { name, value } = e.target;
    let v = value;
    if (name === "notificationMobileNo" || name === "mobileNo" || name === "mobileno") {
      v = value.replace(/\D/g, "").slice(0, 10);
    }
    if (name === "availableQuantity") v = value.replace(/[^\d.]/g, "");
    const fieldName =
      name === "mobileno" || name === "mobileNo"
        ? "notificationMobileNo"
        : name;
    setEditRowData((prev) => ({
      ...prev,
      [fieldName]: v,
      ...(name === "mobileNo" || name === "mobileno" ? { mobileNo: v } : {}),
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editRowData || !editRowData.id) return;

    const mobileRaw =
      editRowData.notificationMobileNo ?? editRowData.mobileNo ?? "";
    const mobileStr = String(mobileRaw).trim();
    if (mobileStr && !INDIAN_MOBILE_REGEX.test(mobileStr)) {
      toast.error("Mobile number must be 10 digits starting with 6, 7, 8 or 9");
      return;
    }

    const { availableQuantity, productMRP, productMSP } = editRowData;
    if (
      availableQuantity !== "" &&
      availableQuantity != null &&
      !(Number(availableQuantity) > 0)
    ) {
      toast.error("Available quantity must be greater than 0.");
      return;
    }
    if (productMRP !== "" && productMRP != null && !(Number(productMRP) > 0)) {
      toast.error("Product MRP must be greater than 0.");
      return;
    }
    if (
      productMSP !== "" &&
      productMSP != null &&
      Number(productMSP) > Number(productMRP)
    ) {
      toast.error("Product MSP cannot be greater than MRP.");
      return;
    }
    for (let i = 1; i <= 5; i++) {
      const imgErr = imageRefError(editRowData[`imgStr${i}`]);
      if (imgErr) {
        toast.error(`Image ${i} ${imgErr}.`);
        return;
      }
    }

    setEditLoading(true);
    try {
      const res = await api.post(
        `/department/updateSRLMSHGsProduct/${editRowData.id}`,
        editRowData,
      );
      const { normalizeMutationResponse } = await import("../../../utils/apiResponse");
      const result = normalizeMutationResponse(res.data);
      if (!result.ok) {
        toast.error(result.message || "Failed to update product");
        return;
      }
      toast.success(result.message || "Product updated successfully");
      setEditModalOpen(false);
      setEditRowData(null);
      fetchData(currentPage, pageSize); // Refresh the list
    } catch (error) {
      console.error("Failed to update product", error);
      toast.error("Failed to update product");
    } finally {
      setEditLoading(false);
    }
  };


  const fetchFullData = async () => {
    try {
      // Try fetching all records from API
      const params = buildFetchParams(0, 2000000000); // very large number to get all
      const res = await api.get("/department/fetchSRLMSHGsProductList", { params });
      console.log("res ::", res);
      const { unwrapDataTable } = await import("../../../utils/apiResponse");
      const { aaData } = unwrapDataTable(res.data);
      const list = aaData || [];

      const uniqueStatuses = Array.from(
        new Map(
          (aaData || []).map(s => [s.statusCode, {
            statusCode: s.statusCode,
            statusLabel: s.statusLabel
          }])
        ).values()
      );

      setBackendStatusList(uniqueStatuses);


      const mapped = list.map((bean, idx) => mapServerRow(bean, idx, 0));



      setAllRows(mapped); // optional: keep for DataTable
      return mapped; // return full data for export
    } catch (err) {
      console.error("Error fetching full data, fallback to table data", err);
      // If API fails, return current table rows
      return rows || [];
    }
  };

  // useEffect(() => {
  //   fetchFullData();
  // }, [filters]);
  const fetchMembers = async (row) => {
    if (!row) return;
    setMembers([]);
    setMembersLoading(true);
    try {
      const params = {
        shgGroupCode: row.groupCode || row.shgCodeRaw || "",
        productId: row.id,
      };
      const res = await api.get(
        "/department/fetchSRLMSHGsMemberInformationProductList",
        { params }
      );
      const { unwrapApiResponse } = await import("../../../utils/apiResponse");
      const members = unwrapApiResponse(res.data);
      setMembers(Array.isArray(members) ? members : []);
    } catch (err) {
      console.error("Error fetching members list", err);
      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  };


  // const fetchProductDetails = async (row) => {
  //   if (!row) return;
  //   setProductHtml("");
  //   setProductLoading(true);
  //   try {
  //     const res = await api.get(`/department/productDetails/${row.id}`, {
  //       responseType: "text",
  //     });
  //     // console.log("data::", res.data);
  //     setProductHtml(res.data || "");
  //   } catch (err) {
  //     console.error("Error fetching product details", err);
  //     setProductHtml("<p>Error loading product details</p>");
  //   } finally {
  //     setProductLoading(false);
  //   }
  // };

  const fetchProductDetails = async (row) => {
    if (!row) return;

    setProductHtml(null);
    setProductLoading(true);

    try {
      const res = await api.get(`/department/productDetailss/${row.id}`);
      const { unwrapApiResponse } = await import("../../../utils/apiResponse");
      setProductHtml(unwrapApiResponse(res.data));
    } catch (err) {
      console.error("Error fetching product details", err);
      setProductHtml({ error: true });
    } finally {
      setProductLoading(false);
    }
  };

  const getProductImages = (product) => {
    if (!product) return [];

    const imgs = [
      product.imgStr1,
      product.imgStr2,
      product.imgStr3,
      product.imgStr4,
      product.imgStr5,
    ];

    const mapped = imgs
      .filter(Boolean)
      .map((img) =>
        img.startsWith("http") ? img : `${BASE_URL}${img}`
      );

    return mapped.length ? mapped : [IMAGE_FALLBACK];
  };

  // React-controlled slider — Bootstrap JS is not loaded (CSS only), so data-bs-slide never worked.
  const ImageSlider = ({ images }) => {
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
      setActiveIndex(0);
    }, [images]);

    if (!images.length) return <p>No images available</p>;

    const goPrev = () =>
      setActiveIndex((i) => (i === 0 ? images.length - 1 : i - 1));
    const goNext = () =>
      setActiveIndex((i) => (i === images.length - 1 ? 0 : i + 1));

    return (
      <div className="position-relative">
        <img
          src={images[activeIndex]}
          className="d-block w-100 rounded"
          style={{ height: "320px", width: "480px", objectFit: "contain", margin: "0 auto" }}
          alt={`product-${activeIndex}`}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = IMAGE_FALLBACK;
          }}
        />
        {images.length > 1 && (
          <>
            <button
              className="carousel-control-prev"
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              style={{ width: "12%" }}
            >
              <span className="carousel-control-prev-icon bg-dark rounded-circle" />
            </button>
            <button
              className="carousel-control-next"
              type="button"
              onClick={goNext}
              aria-label="Next image"
              style={{ width: "12%" }}
            >
              <span className="carousel-control-next-icon bg-dark rounded-circle" />
            </button>
            <div className="text-center mt-2 small text-muted">
              {activeIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>
    );
  };



  // ===== EFFECT =====

  useEffect(() => {
    fetchData(currentPage, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters, sortField, sortOrder, pageSize, currentPage]);

  useEffect(() => {
    if (
      demographyType === "District" &&
      safeDemography?.districtName &&
      districtList.length > 0 &&
      !filters.district
    ) {
      const matchedDistrict = districtList.find(
        (d) =>
          d.demoGraphyNameEnglish?.toLowerCase() ===
          safeDemography.districtName.toLowerCase()
      );

      if (matchedDistrict) {
        setFilters((prev) => ({
          ...prev,
          district: matchedDistrict.demoGraphyId,
        }));
      }
    }
  }, [demographyType, safeDemography, districtList]);


  useEffect(() => {
    api.get("/department/fetchDistrictDemography")
      .then(async (res) => {
        const { unwrapDataTable } = await import("../../../utils/apiResponse");
        setDistrictList(unwrapDataTable(res.data).aaData);
      })
      .catch(() => setDistrictList([]));
  }, []);

  // Set filters.district once on mount if needed . 
  //Already declare above . will cause extra renders and loops. 
  // useEffect(() => {
  //   if (demographyType === "District" && demographyDistrictId && !filters.district) {
  //     setFilters(prev => ({ ...prev, district: demographyDistrictId }));
  //   }
  // }, [demographyType, demographyDistrictId]);

  // Fetch blocks when filters.district changes
  useEffect(() => {
    if (!filters.district) {
      setBlockList([]);
      return;
    }

    api.get(`/department/fetchBlockByDistrictSRLM/${filters.district}`)
      .then(async (res) => {
        const { unwrapDataTable } = await import("../../../utils/apiResponse");
        setBlockList(unwrapDataTable(res.data).aaData);
      })
      .catch(() => setBlockList([]));
  }, [filters.district]);

  useEffect(() => {
    if (demographyType === "District" && demographyDistrictId && !filters.district) {
      setFilters(prev => ({ ...prev, district: demographyDistrictId }));
    }
  }, [demographyType, demographyDistrictId]);

  console.log("demographyDistrictId:", demographyDistrictId);
  console.log("demographyType:", demographyType);
  console.log("filters.district:", filters.district);



  // ===== HANDLERS =====

  const handleSort = (field) => {
    if (!field) return;
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const openActionModal = (row) => {
    setActiveRow(row);
    setDecision("");
    setRemark("");
    setActionModalOpen(true);
  };

  const openMembersModal = (row) => {
    setActiveRow(row);
    setMembersModalOpen(true);
    fetchMembers(row);
  };

  const openProductModal = (row) => {
    setActiveRow(row);
    setProductModalOpen(true);
    fetchProductDetails(row);
  };

  const handleSubmitAction = async (e) => {
    e.preventDefault();
    if (!activeRow || !decision) return;

    setActionModalOpen(false);

    const result = await Swal.fire({
      title: "Confirm Status Update",
      text: "You are about to update the status of this SHG product. This change may not be reversible. Do you want to proceed?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Update",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#e91e63",   // pink theme
      cancelButtonColor: "#6c757d",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);

      const params = {
        shgCode: activeRow.id,
        approveRemark: remark || "",
        decision,
      };

      const res = await api.get("/department/updateShgProductList", { params });
      const { normalizeMutationResponse } = await import("../../../utils/apiResponse");
      const result = normalizeMutationResponse(res.data);
      if (!result.ok) {
        throw new Error(result.message || "Update failed");
      }

      await fetchData(currentPage, pageSize);

      Swal.fire({
        icon: "success",
        title: "Updated!",
        text: result.message || "Status has been updated successfully.",
        timer: 1500,
        showConfirmButton: false,
      });

    } catch (err) {
      console.error("Error updating status", err);

      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err?.message || "Something went wrong while updating.",
      });

    } finally {
      setLoading(false);
      setActionModalOpen(false);
      setActiveRow(null);
      setRemark("");
      setDecision("");
    }
  };

  // ===== COLUMNS =====

  const remarkColumns = useMemo(() => {
    const cols = [];

    if (demographyType === "Block") {
      cols.push({
        header: "Remark by Block",
        accessor: "remarkByBlock",
      });
    }

    if (demographyType === "District") {
      cols.push(
        {
          header: "Remark by Block",
          accessor: "remarkByBlock",
        },
        {
          header: "Remark by District",
          accessor: "remarkByDistrict",
        }
      );
    }

    if (demographyType === "State") {
      cols.push(
        {
          header: "Remark by Block",
          accessor: "remarkByBlock",
        },
        {
          header: "Remark by District",
          accessor: "remarkByDistrict",
        },
        {
          header: "Remark by State",
          accessor: "remarkByState",
        }
      );
    }

    return cols;
  }, [demographyType]);

  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "District", accessor: "district", sortable: true },
      { header: "Block", accessor: "block", sortable: true },
      { header: "SHG Code", accessor: "groupCode", sortable: true },
      { header: "SHG Name", accessor: "groupName", sortable: true },
      { header: "Entity Type", accessor: "entityType" },
      { header: "Category", accessor: "categoryName" },
      { header: "Product Name", accessor: "productName", sortable: true },
      // { header: "Description", accessor: "description" },
      { header: "Actual Price", accessor: "priceMRP", sortable: true },
      // { header: "Price (MSP)", accessor: "priceMSP", sortable: true },
      { header: "Mobile No", accessor: "mobileNo" },
      { header: "Total Members", accessor: "totalMember" },
      { header: "Added By", accessor: "addedBy" },
      {
        header: "Date of Creation",
        accessor: "dateOfCreation",
        sortable: true,
      },
      {
        header: "Status",
        accessor: "status",
        sortable: true,
        render: (row) => row.status,
        // render: (row) => (
        //   <span className={`status-pill status-${row.rawStatus ?? "0"}`}>
        //     {row.status}
        //   </span>
        // ),
      },

      //Added three column for remarks by each user


      ...remarkColumns,

      // {
      //   header: "Action",
      //   accessor: "action",
      //   render: (row) => (
      //     <button
      //       type="button"
      //       className="btn-pink"
      //       onClick={() => openActionModal(row)}
      //     >
      //       Action
      //     </button>
      //   ),
      // },

      // {
      //   header: "Action 2",
      //   accessor: "action2",
      //   render: (row) => {
      //     const handleClick = () => {
      //       if (row.status === "Approved") {
      //         toast.info("This item is already Approved.");
      //       } else if (row.status === "Published") {
      //         toast.info("This item is already Published.");
      //       } else {
      //         navigate(`/admin/shgProductMappingList/edit/${row.id}`);
      //       }
      //     };

      //     return (
      //       <button
      //         type="button"
      //         className="btn btn-warning btn-sm"
      //         onClick={handleClick}
      //       >
      //         Edit
      //       </button>
      //     );
      //   }
      // }
      {
        header: "Action",
        accessor: "action",
        render: (row) => {
          const actionDisabled = isActionDisabled(row, demographyType);
          const editDisabled = isEditDisabled(row, demographyType);

          return (
            <div className="d-flex align-items-center gap-2">

              {/* ACTION */}
              <button
                type="button"
                className="btn-pink"
                disabled={actionDisabled}
                onClick={() => openActionModal(row)}
                style={{
                  opacity: actionDisabled ? 0.5 : 1,
                  cursor: actionDisabled ? "not-allowed" : "pointer",
                }}
              >
                Action
              </button>

              {/* EDIT */}
              <button
                type="button"
                className="btn btn-warning btn-sm"
                disabled={editDisabled}
                onClick={() =>
                  navigate(`/admin/shgProductMappingList/edit/${row.id}`)
                }
                style={{
                  opacity: editDisabled ? 0.5 : 1,
                  cursor: editDisabled ? "not-allowed" : "pointer",
                }}
              >
                Edit
              </button>
            </div>
          );
        },

      }

      ,

      {
        header: "More Details",
        accessor: "moreDetails",
        render: (row) => (
          <button
            type="button"
            className="btn-pink"
            onClick={() => openProductModal(row)}
          >
            Product Details
          </button>
        ),
      },
      {
        header: "Member List",
        accessor: "requirementList",
        render: (row) => (
          <button
            type="button"
            className="btn-pink"
            onClick={() => openMembersModal(row)}
          >
            Members
          </button>
        ),
      },


    ],
    [currentPage, pageSize]
  );

  // ===== EXPORT MAPPING =====

  // const exportMapping = useMemo(
  //   () => [
  //     { label: "District", key: "district" },
  //     { label: "Block", key: "block" },
  //     { label: "SHG Code", key: "groupCode" },
  //     { label: "SHG Name", key: "groupName" },
  //     { label: "Entity Type", key: "entityType" },
  //     { label: "Category", key: "categoryName" },
  //     { label: "Product Name", key: "productName" },
  //    // { label: "Description", key: "description" },
  //     { label: "Price (MRP)", key: "priceMRP" },
  //     // { label: "Price (MSP)", key: "priceMSP" },
  //     { label: "Mobile No", key: "mobileNo" },
  //     { label: "Total Members", key: "totalMember" },
  //     { label: "Added By", key: "addedBy" },
  //     { label: "Date of Creation", key: "dateOfCreation" },
  //     { label: "Status", key: "status" },

  //     //{ label: "Remark (Block)", key: "remarkByBlock" },
  //     //{ label: "Remark (District)", key: "remarkByDistrict" },
  //     //{ label: "Remark (State)", key: "remarkByState" },

  //   ],
  //   []
  // );

 const exportMapping = useMemo(() => {
  return columns
    .filter(col =>
      col.accessor &&
      !["sno", "action", "moreDetails", "requirementList"].includes(col.accessor)
    )
    .map(col => ({
      label: col.header,
      key: col.accessor
    }));
}, [columns]);



  // ===== FILTER CONFIG (DataTable ko dene ke liye) =====
  const filterableColumns =
    demographyType === "Block"
      ? ["status"]           // block user: only status filter visible
      : demographyType === "District"
        ? ["block", "status"]  // district user: block + status filters
        : ["district", "block", "status"]; // admin/others: all filters



  console.log("Filters sent to DataTable:", getTableFilters());
  console.log("API_BASE_URL:", API_BASE_URL);
  console.log("districtList:", districtList);
  console.log("blockList:", blockList);
  console.log("filters:", filters);
  console.log("rows:", rows);
  console.log("getTableFilters:", getTableFilters());


  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="SHG Product Mapping List For Approval" />

      <DataTable
        config={{
          columns,
          data: rows,
          fullData: allRows,
          search,
          setSearch,
          filters: getTableFilters(),
          setFilters,
          sortField,
          sortOrder,
          handleSort,
          pageSize,
          setPageSize: (size) => {
            setPageSize(size);
            setCurrentPage(1);
          },
          currentPage,
          setCurrentPage,
          totalRecords,
          loading,
          fetchFullData,
          filterableColumns,

        }}
        export={{
          mapping: exportMapping,
          fileName: "SHG_Product_Mapping_List",
        }}
      />

      {/* ===== ACTION MODAL ===== */}
      {actionModalOpen && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal">
            <div className="custom-modal-header">
              <h5 className="custom-modal-title">
                Action on SHG Product Mapping
              </h5>
              <button
                type="button"
                className="custom-modal-close"
                onClick={() => setActionModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmitAction}>
              <div className="row">
                <div className="form-group col-md-6">
                  <label>
                    Action (Approve / Publish / Unpublish / Reject)
                    <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={decision}
                    onChange={(e) => setDecision(e.target.value)}
                    required
                  >
                    <option value="">Select Decision</option>

                    {demographyType === "Block" && (
                      <>
                        <option value="2">Approve</option>
                        <option value="1">Reject</option>
                      </>
                    )}

                    {demographyType === "District" && (
                      <>
                        <option value="4">Approve</option>
                        <option value="3">Reject</option>
                      </>
                    )}

                    {demographyType === "State" && (
                      <>
                        {String(activeRow?.rawStatus) === "6" ? (
                          <>
                            {/* Already approved → only publish controls */}
                            <option value="7">Publish</option>
                            <option value="8">Unpublish</option>
                          </>
                        ) : (
                          <>
                            {/* Not approved yet → show all */}
                            <option value="5">Reject</option>
                            <option value="6">Approve</option>
                            <option value="7">Publish</option>
                            <option value="8">Unpublish</option>
                          </>
                        )}
                      </>
                    )}


                  </select>



                </div>

                <div className="form-group col-md-6">
                  <label>Approve Remark</label>
                  <input
                    type="text"
                    className="form-control"
                    value={remark}
                    maxLength={100}
                    onChange={(e) => setRemark(e.target.value)}
                  />
                </div>
              </div>

              <div className="custom-modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActionModalOpen(false)}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={loading}
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== MEMBERS / REQUIREMENT LIST MODAL ===== */}
      {membersModalOpen && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal custom-modal-lg">
            <div className="custom-modal-header">
              <h5 className="custom-modal-title">
                Member List (SHG Members)
              </h5>
              <button
                type="button"
                className="custom-modal-close"
                onClick={() => {
                  setMembersModalOpen(false);
                  setActiveRow(null);
                }}
              >
                ×
              </button>
            </div>

            {membersLoading ? (
              <p>Loading...</p>
            ) : members && members.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-bordered table-sm">
                  <thead>
                    <tr>
                      <th>Member Code</th>
                      <th>Member Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m, idx) => (
                      <tr key={idx}>
                        <td>{m.memberId ?? ""}</td>
                        <td>{m.memberName ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No records found.</p>
            )}
          </div>
        </div>
      )}

      {/* ===== PRODUCT DETAILS MODAL ===== */}
      {productModalOpen && (
  <div className="custom-modal-backdrop">
    <div className="custom-modal custom-modal-xl product-modal">
      
      {/* ===== HEADER ===== */}
      <div className="custom-modal-header product-header">
        <h4 className="custom-modal-title">
          <i className="bi bi-box-seam me-2"></i>
          PRODUCT DETAILS
        </h4>
        <button
          type="button"
          className="custom-modal-close modern-close"
          onClick={() => {
            setProductModalOpen(false);
            setActiveRow(null);
          }}
        >
          ×
        </button>
      </div>

      {/* ===== BODY ===== */}
      <div className="product-modal-body">

        {productLoading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="mt-2">Loading Product Details...</p>
          </div>
        ) : productHtml?.error ? (
          <div className="alert alert-danger">
            Error loading product details
          </div>
        ) : productHtml ? (
          <>
            {/* ===== PRODUCT BASIC INFO ===== */}
            <div className="product-info-card">
              <div className="row g-3">

                <InfoItem label="Product Name" value={productHtml?.productName} />
                <InfoItem label="Category" value={productHtml?.categoryName} />
                 <InfoItem label="Category" value={productHtml?.subCategoryName} />
                <InfoItem label="Actual Price" value={productHtml?.productMRP} />
                <InfoItem label="Unit" value={productHtml?.unitName} />
                <InfoItem label="Group" value={productHtml?.groupName} />

              </div>

              {productHtml?.productDescription && (
                <div className="mt-3">
                  <label className="info-label">Description</label>
                  <div className="description-box">
                    {productHtml.productDescription}
                  </div>
                </div>
              )}
            </div>

            {/* ===== ATTRIBUTES TABLE ===== */}
            {productHtml?.productSupplierAttributes &&
              productHtml.productSupplierAttributes.length > 0 && (
                <div className="attributes-section mt-4">
                  <h6 className="section-title">Product Attributes</h6>
                  <div className="table-responsive">
                    <table className="table table-bordered attribute-table">
                      <thead>
                        <tr>
                          <th>Attribute</th>
                          <th>Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productHtml.productSupplierAttributes.map((attr, index) => (
                          <tr key={index}>
                            <td>{attr.attributeName || "-"}</td>
                            <td>{attr.attributeValue || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            {/* ===== IMAGE SLIDER ===== */}
            <div className="mt-4">
              <h6 className="section-title">Product Images</h6>
              <ImageSlider images={getProductImages(productHtml)} />
            </div>
          </>
        ) : (
          <div className="text-center py-4 text-muted">
            No data found
          </div>
        )}
      </div>
    </div>
  </div>
)}

      {editModalOpen && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal custom-modal-lg">
            <div className="custom-modal-header">
              <h5 className="custom-modal-title">Edit SHG Product Mapping</h5>
              <button
                type="button"
                className="custom-modal-close"
                onClick={() => {
                  setEditModalOpen(false);
                  setEditRowData(null);
                }}
              >
                ×
              </button>
            </div>

            {editLoading ? (
              <p>Loading...</p>
            ) : editRowData ? (
              <form onSubmit={handleEditSubmit}>
                <div className="row">
                  {/* Existing fields you already have */}
                  <div className="form-group col-md-6 mb-3">
                    <label>SHG Code</label>
                    <input
                      type="text"
                      name="shgCode"
                      className="form-control"
                      value={editRowData.shgCode || ""}
                      onChange={handleEditChange}
                      readOnly
                    />
                  </div>

                  {/* ... other existing inputs ... */}

                  {/* Updated fields */}
                  <div className="form-group col-md-6 mb-3">
                    <label>Category Name</label>
                    <input
                      type="text"
                      name="categoryName"
                      className="form-control"
                      value={editRowData.categoryName || ""}
                      onChange={handleEditChange}
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Product Name</label>
                    <input
                      type="text"
                      name="productName"
                      className="form-control"
                      value={editRowData.productName || ""}
                      onChange={handleEditChange}
                      required
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Unit Name</label>
                    <input
                      type="text"
                      name="unitName"
                      className="form-control"
                      value={editRowData.unitName || ""}
                      onChange={handleEditChange}
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Product Description</label>
                    <textarea
                      name="productDescription"
                      className="form-control"
                      value={editRowData.productDescription || ""}
                      onChange={handleEditChange}
                      rows={3}
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Product Keywords</label>
                    <input
                      type="text"
                      name="productKeyWords"
                      className="form-control"
                      value={editRowData.productKeyWords || ""}
                      onChange={handleEditChange}
                      placeholder="Comma separated keywords"
                    />
                  </div>


                  <div className="form-group col-md-6 mb-3">
                    <label>Available Quantity</label>
                    <input
                      type="text"
                      name="availablequantity"
                      className="form-control"
                      value={editRowData.availableQuantity || ""}
                      onChange={handleEditChange}
                      placeholder="availableQuantity"
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Product MRP</label>
                    <input
                      type="number"
                      name="productMRP"
                      className="form-control"
                      value={editRowData.productMRP ?? ""}
                      onChange={handleEditChange}
                      step="0.01"
                      min={0}
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Mobile No.</label>
                    <input
                      type="number"
                      name="mobileno"
                      className="form-control"
                      value={editRowData.mobileNo ?? ""}
                      onChange={handleEditChange}
                      step="0.01"
                      min={0}
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Product MSP</label>
                    <input
                      type="number"
                      name="productMSP"
                      className="form-control"
                      value={editRowData.productMSP ?? ""}
                      onChange={handleEditChange}
                      step="0.01"
                      min={0}
                    />
                  </div>

                  {/* Image URLs or image paths inputs */}
                  <div className="form-group col-md-6 mb-3">
                    <label>Image 1 URL</label>
                    <input
                      type="text"
                      name="imgStr1"
                      className="form-control"
                      value={editRowData.imgStr1 || ""}
                      onChange={handleEditChange}
                      placeholder="Enter image URL or path"
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Image 2 URL</label>
                    <input
                      type="text"
                      name="imgStr2"
                      className="form-control"
                      value={editRowData.imgStr2 || ""}
                      onChange={handleEditChange}
                      placeholder="Enter image URL or path"
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Image 3 URL</label>
                    <input
                      type="text"
                      name="imgStr3"
                      className="form-control"
                      value={editRowData.imgStr3 || ""}
                      onChange={handleEditChange}
                      placeholder="Enter image URL or path"
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Image 4 URL</label>
                    <input
                      type="text"
                      name="imgStr4"
                      className="form-control"
                      value={editRowData.imgStr4 || ""}
                      onChange={handleEditChange}
                      placeholder="Enter image URL or path"
                    />
                  </div>

                  <div className="form-group col-md-6 mb-3">
                    <label>Image 5 URL</label>
                    <input
                      type="text"
                      name="imgStr5"
                      className="form-control"
                      value={editRowData.imgStr5 || ""}
                      onChange={handleEditChange}
                      placeholder="Enter image URL or path"
                    />
                  </div>
                </div>

                <div className="custom-modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm me-2"
                    onClick={() => {
                      setEditModalOpen(false);
                      setEditRowData(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={editLoading}>
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <p>No data found for editing</p>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default SHGProductMappingApproval;
