import api from "./api";
import { unwrapPageData } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// API
const API_COLLECTION_REPORT = `${BASE}/reports/paymentCollection`;

/**
 * Format API date
 * Example:
 * 2026-08-22T12:45:33
 *        ↓
 * 22-08-2026
 */
const formatISODate = (dateString) => {
  if (!dateString) return "-";

  const [year, month, day] = dateString.split("T")[0].split("-");

  return `${day}-${month}-${year}`;
};

/**
 * Normalize API Row
 * Backend API → Frontend Table
 */
const normalizeCollectionRow = (row) => ({
  orderId: row.orderId ?? "-",
  orderNumber: row.orderNumber ?? "-",
  orderDate: formatISODate(row.orderDate),

  customerName: row.customerName ?? "-",
  customerMobile: row.customerMobile ?? "-",
  customerEmail: row.customerEmail ?? "-",

  orderAmount: row.orderAmount ?? 0,

  paymentStatus: row.paymentStatus ?? "-",
  paymentMode: row.paymentMode ?? "-",
  paymentTransactionId: row.paymentTransactionId ?? "-",

  shgCode: row.shgCode ?? "-",
  shgName: row.shgName ?? "-",

  productName: row.productName ?? "-",
  productQuantity: row.productQuantity ?? "-",

  warehouseId: row.warehouseId ?? "-",
  warehouseName: row.warehouseName ?? "-",

  financialYear: row.financialYear ?? "-",
});

/**
 * Fetch Collection Report
 *
 * Supports:
 * - Pagination
 * - Sorting
 * - Search
 * - Financial Year
 */
export const fetchCollectionReport = async ({
  page = 0,
  size = 20,
  sortField,
  sortOrder,
  search,
  financialYear,
} = {}) => {
  const params = {
    page,
    size,

    ...(sortField && sortOrder
      ? {
          sort: `${sortField},${sortOrder}`,
        }
      : {}),

    ...(search
      ? {
          search,
        }
      : {}),

    ...(financialYear
      ? {
          financialYear,
        }
      : {}),
  };

  try {
    const { data: body } = await api.get(API_COLLECTION_REPORT, {
      params,
      withCredentials: true,
    });
    const page = unwrapPageData(body);

    return {
      list: page.content.map(normalizeCollectionRow),
      totalRecords: page.totalElements ?? 0,
    };
  } catch (err) {
    console.error("Fetch Collection Report Error:", err);

    return {
      list: [],
      totalRecords: 0,
    };
  }
};

/**
 * Fetch All Collection Records For Export
 */
export const fetchAllCollectionForExport = async (options = {}) => {
  const res = await fetchCollectionReport({
    ...options,

    // Start from first page
    page: 0,

    // Fetch all matching records
    size: 100000,
  });

  return res.list;
};