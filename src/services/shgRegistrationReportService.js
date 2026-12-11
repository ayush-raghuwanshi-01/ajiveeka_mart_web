import api from "./api";

const BASE = process.env.REACT_APP_API_URL || "";

// APIs
const API_SHG_REPORT = `${BASE}/reports/shg`;
const API_BLOCK = `${BASE}/department/fetchBlockByDistrictSRLM`;

/** SHG Status Dropdown */
export const shgStatus = [
  { id: "Approved", name: "Approved" },
  { id: "Pending at Block", name: "Pending at Block" },
  { id: "Pending at District", name: "Pending at District" },
  { id: "Pending at State", name: "Pending at State" },
  { id: "Rejected by Block", name: "Rejected by Block" },
  { id: "Rejected by District", name: "Rejected by District" },
  { id: "Rejected by State", name: "Rejected by State" },
];

const formatDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d)) return "-";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

/** Normalize SHG row */
const normalizeShgRow = (row) => ({
  shgId: row.shgId || "-",
  shgName: row.shgName || "-",
  district: row.district || "-",
  block: row.block || "-",
  registrationDate: formatDate(row.registrationDate),    
  contactPerson: row.contactPerson || "-",
  mobileNumber: row.mobileNumber || "-",
  status: row.status || "-",
  warehouseAssigned: row.warehouseAssigned || "-",
  onboardingCompletionDate: formatDate(row.onboardingCompletionDate),  
  totalProductsPublished: row.totalProductPublished ?? 0,
  totalOrdersReceived: row.totalOrderReceived ?? 0,
  totalRevenue: row.totalRevenue ?? 0,
  __raw: row,
});

/** Fetch SHG report */
export const fetchShgReport = async ({
  page = 0,
  size = 20,
  sortField,
  sortOrder,
  fyId,
  shgName,
  districtId,
  blockId,
  status,
} = {}) => {
  const params = {
    page,
    size,
    ...(sortField && sortOrder ? { sort: `${sortField},${sortOrder}` } : {}),
    ...(fyId ? { fyId } : {}),
    ...(shgName ? { shgName } : {}),
    ...(districtId ? { districtId } : {}),
    ...(blockId ? { blockId } : {}),
    ...(status && status !== "All" ? { status } : {}),
  };

  try {
    const { data = {} } = await api.get(API_SHG_REPORT, {
      params,
      withCredentials: true,
    });

    return {
      list: Array.isArray(data.content)
        ? data.content.map(normalizeShgRow)
        : [],
      totalRecords: data.totalElements ?? 0,
    };
  } catch (err) {
    console.error("Fetch SHG Report Error:", err);
    return { list: [], totalRecords: 0 };
  }
};

/** Normalize Block dropdown */
const normalizeBlockResponse = (resp) =>
  (resp?.aaData || []).map((b) => ({
    label: b.demoGraphyNameEnglish || "-",
    value: b.demoGraphyId,
  }));

/** Fetch blocks */
export const fetchBlocksByDistrict = async (districtId) => {
  if (!districtId) return [];
  try {
    const { data } = await api.get(`${API_BLOCK}/${districtId}`);
    return normalizeBlockResponse(data);
  } catch {
    return [];
  }
};

/** Export all */
export const fetchAllShgForExport = async (options = {}) => {
  const res = await fetchShgReport({ ...options, page: 0, size: 100000 });
  return res.list;
};

/** Financial Years (static for now) */
const API_FY = `${BASE}/api/financial-year/list`;

export const fetchFinancialYears = async () => {
  try {
    const { data } = await api.get(API_FY, { withCredentials: true });
    return (data || []).map((fy) => ({
      label: fy.year || fy.financialYear,
      value: fy.financialYear || fy.financialYearId,
    }));
  } catch (e) {
    console.error("FY fetch error", e);
    return [];
  }
};
