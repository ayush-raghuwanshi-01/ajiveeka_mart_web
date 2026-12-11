import api from "./api";

const BASE = process.env.REACT_APP_API_URL || "";

// APIs
const API_PRODUCT_PUBLISHED_REPORT = `${BASE}/reports/productPublished`;

/** Product Status Dropdown */
export const productStatus = [
  { id: 0, name: "Pending" },
  { id: 1, name: "Approve" },
  { id: 2, name: "Publish" },
  { id: 3, name: "Unpublish" },
  { id: 4, name: "Reject" },
];

/** Member Types Dropdown */
export const productMemberTypes = [
  { id: "Individual", name: "Individual" },
  { id: "Group", name: "Group" },
];
const API_FINANCIAL_YEARS = `${BASE}/api/financial-year/list`;

export const fetchFinancialYears = async () => {
  try {
    const { data } = await api.get(API_FINANCIAL_YEARS, {
      withCredentials: true,
    });

    return Array.isArray(data)
      ? data.map((fy) => ({
          id: fy.id,
          year: fy.financialYear,
        }))
      : [];
  } catch (err) {
    console.error("Fetch Financial Years Error:", err);
    return [];
  }
};
/** Normalize Product row */
const normalizeProductRow = (row) => ({
  productId: row.productId || "-",
  productName: row.productName || "-",
  shgName: row.shgName || "-",
  district: row.district || "-",
  block: row.block || "-",
  category: row.category || "-",
  mrp: row.mrp ?? "-",
  sellingPrice: row.sellingPrice ?? "-",
  listingDate: row.listingDate || "-", // optionally format date
  statusText: row.statusText || "-",
  memberType: row.memberType || "-",
  __raw: row, // keep raw object if needed
});

/** Fetch Product Published Report */
export const fetchProductPublishedReport = async ({
  page = 0,
  size = 20,
  sortField,
  sortOrder,
  fyId, // <--- added fyId
  shgName,
  status,
  memberType,
} = {}) => {
  const params = {
    page,
    size,
    ...(sortField && sortOrder ? { sort: `${sortField},${sortOrder}` } : {}),
    ...(fyId ? { fyId } : {}), // <--- send fyId to backend
    ...(shgName ? { shgName } : {}),
    ...(status !== undefined && status !== null ? { status } : {}),
    ...(memberType ? { memberType } : {}),
  };

  try {
    const { data = {} } = await api.get(API_PRODUCT_PUBLISHED_REPORT, {
      params,
      withCredentials: true,
    });

    return {
      list: Array.isArray(data.content)
        ? data.content.map(normalizeProductRow)
        : [],
      totalRecords: data.totalElements ?? 0,
      totalPages: data.totalPages ?? 0,
      pageNumber: data.number ?? 0,
      pageSize: data.size ?? 0,
    };
  } catch (err) {
    console.error("Fetch Product Published Report Error:", err);
    return { list: [], totalRecords: 0, totalPages: 0, pageNumber: 0, pageSize: 0 };
  }
};

/** Export all products for export */
export const fetchAllProductsForExport = async (options = {}) => {
  const res = await fetchProductPublishedReport({ ...options, page: 0, size: 100000 });
  return res.list;
};
