import api from "./api";
import { unwrapPageData } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// APIs
const API_INVENTORY_SUMMARY = `${BASE}/reports/inventorySummary`;

/** Normalize Inventory Summary row */
const normalizeInventoryRow = (row) => ({
  warehouseName: row.warehouseName || "-",
  productId: row.productId ?? "-",
  productName: row.productName || "-",
  shgName: row.shgName || "-",
  stockIn: row.stockIn ?? 0,
  stockOut: row.stockOut ?? 0,
  availableStock:
    (row.stockIn ?? 0) - (row.stockOut ?? 0),
  __raw: row,
});



export const fetchInventorySummaryReport = async ({
  page = 0,
  size = 20,
  sortField,
  sortOrder,
  shgName,
  warehouseFilter,
  warehouseId,
  fyId,                // ✅ NEW
} = {}) => {
  const params = {
    page,
    size,
    ...(sortField && sortOrder ? { sort: `${sortField},${sortOrder}` } : {}),
    ...(shgName ? { shgName } : {}),
    ...(warehouseFilter ? { warehouseFilter } : {}),
    ...(warehouseId ? { warehouseId } : {}),
    ...(fyId !== null &&
    fyId !== undefined &&
    fyId !== "" &&
    Number.isFinite(Number(fyId))
      ? { fyId: Number(fyId) }
      : {}),
  };

  try {
    const { data: body } = await api.get(API_INVENTORY_SUMMARY, {
      params,
      withCredentials: true,
    });
    const page = unwrapPageData(body);

    return {
      list: page.content,
      totalRecords: page.totalElements ?? 0,
    };
  } catch (err) {
    console.error("Fetch Inventory Summary Report Error:", err);
    return { list: [], totalRecords: 0 };
  }
};

/** Export all Inventory Summary (no pagination) */
export const fetchAllInventorySummaryForExport = async (options = {}) => {
  const res = await fetchInventorySummaryReport({
    ...options,
    page: 0,
    size: 100000,
  });
  return res.list;
};
export { fetchFinancialYears } from "./shgRegistrationReportService";