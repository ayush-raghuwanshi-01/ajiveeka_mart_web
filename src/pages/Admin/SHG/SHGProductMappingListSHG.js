import React, { useEffect, useMemo, useState } from "react";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import api from "../../../services/api";

// ====== API BASE URL (from .env) ======
const API_BASE_URL = process.env.REACT_APP_API_URL;
const BASE_URL = process.env.REACT_APP_API_URL || "";
const IMAGE_FALLBACK = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;



// const api = axios.create({
//   baseURL: API_BASE_URL,
//   withCredentials: true, // session login ke liye
// });

// ====== STATUS MAPPING ======
const STATUS_LABELS = {
  "0": "Pending at Block",
  "1": "Rejected by Block",
  "2": "Approved by Block / Pending at District",
  "3": "Rejected at District",
  "4": "Approved by District / Pending at State",
  "5": "Rejected at State",
  "6": "Approved by State",
  "7": "Published",
  "8": "Unpublished",
};

const STATUS_FROM_LABEL = {
  Pending_at_Block: "0",
  Rejected_by_Block: "1",
  Approved_by_Block_Pending_at_District: "2",
  Rejected_at_District: "3",
  Approved_by_District_Pending_at_State: "4",
  Rejected_at_State: "5",
  Approved_by_State: "6",
  Published: "7",
  Unpublished: "8"
};

// backend sort fields (same mapping as your approval page)
const SORT_FIELD_MAP = {
  district: "shgDistrict",
  block: "shgblock",
  groupCode: "shgCode",
  groupName: "shgname",
  categoryName: "categoryName",
  productName: "productName",
  description: "description",
  priceMRP: "priceMRP",
  priceMSP: "priceMSP",
  mobileNo: "notificationMobileNo",
  totalMember: "totalMember",
  addedBy: "addedBy",
  dateOfCreation: "createdDate",
  status: "status",
};

const mapStatus = (code) => {
  const c = code == null ? "0" : String(code);
  return STATUS_LABELS[c] || "Pending";
};

const SHGMyProductMappingList = () => {
  // Table data state
  const [rows, setRows] = useState([]);
  const [allRows, setAllRows] = useState([]);

  // Search & filters (SHG list me district/localbody/block ki zarurat nahi, sirf status ok)
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    status: "",
  });

  // Sorting & pagination
  const [sortField, setSortField] = useState("dateOfCreation");
  const [sortOrder, setSortOrder] = useState("desc");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);

  // Members/modal
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);

  // Product details modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productHtml, setProductHtml] = useState("");
  const [productLoading, setProductLoading] = useState(false);

  const [activeRow, setActiveRow] = useState(null);

  // ===== HELPERS =====
  const buildFetchParams = (start, length) => {
    const statusLabel = filters?.status || "";
    const dispStatus =
      STATUS_FROM_LABEL[statusLabel] !== undefined
        ? STATUS_FROM_LABEL[statusLabel]
        : "";

    const sortKey = SORT_FIELD_MAP[sortField] || "id";

    return {
      searchBoxVal: search?.trim() || "",
      dispStatus: dispStatus || "",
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
    categoryName: bean.categoryName ?? "",
    productName: bean.productName ?? "",
    description: bean.description ?? "",
    priceMRP: bean.priceMRP ?? "NA",
    priceMSP: bean.priceMSP ?? "NA",
    mobileNo: bean.notificationMobileNo ?? "NA",
    totalMember: bean.totalMember ?? "NA",
    addedBy: bean.addedBy ?? "",
    // dateOfCreation: bean.createdDate ?? "",
    dateOfCreation: bean.createdDate
  ? bean.createdDate.split("T")[0]
  : "",
    // rawStatus: bean.status,
    // status: mapStatus(bean.status),

    rawStatus: bean.statusCode,
status: mapStatus(bean.statusCode),
    shgCodeRaw: bean.shgCode,
    rejectBy: bean.rejectedBy ?? "",
    rejectRemark: bean.rejectRemark ?? "",
  });

  // ===== DATA FETCH =====
  const fetchData = async (page = currentPage, size = pageSize) => {
    setLoading(true);
    try {
      const start = (page - 1) * size;
      const params = buildFetchParams(start, size);
      // ✅ NEW SHG-ONLY API
      const res = await api.get("department/fetchMyProductMappingList", { params });

      const { unwrapDataTable } = await import("../../../utils/apiResponse");
      const { iTotalRecords, aaData } = unwrapDataTable(res.data);
      const list = aaData || [];

      const mapped = list.map((bean, idx) => mapServerRow(bean, idx, start));
      setRows(mapped);
      setTotalRecords(iTotalRecords ?? mapped.length);
    } catch (err) {
      console.error("Error fetching MY SHG product mapping list", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFullData = async () => {
    try {
      const params = buildFetchParams(0, 2147483647);
      const res = await api.get("department/fetchMyProductMappingList", { params });
      const { unwrapDataTable } = await import("../../../utils/apiResponse");
      const { aaData } = unwrapDataTable(res.data);
      const list = aaData || [];
      const mapped = list.map((bean, idx) => mapServerRow(bean, idx, 0));
      setAllRows(mapped);
      return mapped;
    } catch (err) {
      console.error("Error fetching full data", err);
      return [];
    }
  };

  // NOTE: ye existing department endpoints hi use kar rahe hain (jaise tumhare page me hai)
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
      // setProductHtml("<p>Error loading product details</p>");
          setProductHtml({ error: true });

    } finally {
      setProductLoading(false);
    }
  };

  // ===== EFFECT =====
  useEffect(() => {
    fetchData(currentPage, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters, sortField, sortOrder, pageSize, currentPage]);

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

  // ===== COLUMNS (✅ Action column removed) =====
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "District", accessor: "district", sortable: true },
      { header: "Block", accessor: "block", sortable: true },
      { header: "Group Code", accessor: "groupCode", sortable: true },
      { header: "Group Name", accessor: "groupName", sortable: true },
      { header: "Category", accessor: "categoryName" },
      { header: "Product Name", accessor: "productName", sortable: true },
      { header: "Description", accessor: "description" },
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
        render: (row) => (
          <span className={`${row.rawStatus ?? "0"}`}>
            {row.status}
          </span>
        ),
      },
      {
        header: "Rejected By",
        accessor: "rejectBy",
        render: (row) => row.rejectBy || "-",
      },
      {
        header: "Reject Remark",
        accessor: "rejectRemark",
        render: (row) => row.rejectRemark || "-",
      },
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
  const exportMapping = useMemo(
    () => [
      { label: "District", key: "district" },
      { label: "Block", key: "block" },
      { label: "Group Code", key: "groupCode" },
      { label: "Group Name", key: "groupName" },
      { label: "Category", key: "categoryName" },
      { label: "Product Name", key: "productName" },
      { label: "Description", key: "description" },
      { label: "Price (MRP)", key: "priceMRP" },
     // { label: "Price (MSP)", key: "priceMSP" },
      { label: "Mobile No", key: "mobileNo" },
      { label: "Total Members", key: "totalMember" },
      { label: "Added By", key: "addedBy" },
      { label: "Date of Creation", key: "dateOfCreation" },
      { label: "Status", key: "status" },
      { label: "Rejected By", key: "rejectBy" },
      { label: "Reject Remark", key: "rejectRemark" },
    ],
    []
  );

  // ===== FILTER CONFIG =====
  // const filterableColumns = {
  //   status: {
  //     type: "dropdown",
  //     options: ["Pending", "Approved", "Published", "UnPublished", "Rejected"],
  //   },
  // };

  const filterableColumns = [
  {
    accessor: "status",
    type: "dropdown",
    options: ["Pending", "Approved", "Publish", "UnPublished", "Rejected"],
  },
];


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
const InfoItem = ({ label, value }) => (
  <div className="col-md-6">
    <div className="info-item">
      <label className="info-label">{label}</label>
      <div className="info-value">
        {value && value !== "null" ? value : "-"}
      </div>
    </div>
  </div>
);
  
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

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="My SHG Product Mapping List" />

      <DataTable
        config={{
          columns,
          data: rows,
          fullData: allRows,
          search,
          setSearch,
          filters,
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
          fileName: "MY_SHG_Product_Mapping_List",
        }}
      />

      {/* ===== MEMBERS MODAL ===== */}
      {membersModalOpen && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal custom-modal-lg">
            <div className="custom-modal-header">
              <h5 className="custom-modal-title">Requirement List (Members)</h5>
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
            {/* ===== BASIC INFO ===== */}
            <div className="product-info-card">
              <div className="row g-3">

                <InfoItem label="Product Name" value={productHtml?.productName} />
                <InfoItem label="Category" value={productHtml?.categoryName} />
              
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

            {/* ===== ATTRIBUTES ===== */}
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
    </div>
  );
};

export default SHGMyProductMappingList;
