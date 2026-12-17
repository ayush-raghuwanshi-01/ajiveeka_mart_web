import api from "./api";
import { unwrapPageData } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// API
const API_DISBURSEMENT_REPORT = `${BASE}/reports/paymentDisbursement`;

/**
 * Format API date
 *
 * Example:
 * 2026-08-18T15:15:52
 *        ↓
 * 18-08-2026
 */
const formatISODate = (dateString) => {
  if (!dateString) return "-";

  const datePart = dateString.split("T")[0];

  if (!datePart) return "-";

  const [year, month, day] = datePart.split("-");

  return `${day}-${month}-${year}`;
};

/**
 * Normalize Disbursement Row
 *
 * Backend API → Frontend Table
 */
const normalizeDisbursementRow = (row) => ({
  beneficiaryId: row.beneficiaryId ?? "-",
  beneficiaryName: row.beneficiaryName ?? "-",

  shgMemberId: row.shgMemberId ?? "-",
  shgCode: row.shgCode ?? "-",
  shgName: row.shgName ?? "-",

  districtName: row.districtName ?? "-",
  blockName: row.blockName ?? "-",

  accountNumber: row.accountNumber ?? "-",
  bankName: row.bankName ?? "-",
  branchName: row.branchName ?? "-",
  ifscCode: row.ifscCode ?? "-",

  individualAmount: row.individualAmount ?? 0,

  orderNumber: row.orderNumber ?? "-",

  // paymentStatusId: row.paymentStatusId ?? "-",
    paymentStatusId: row?.paymentStatusId ?? null,

    paymentStatus:
      String(row?.paymentStatusId) === "110"
        ? "Failed"
        : String(row?.paymentStatusId) === "120"
        ? "Success"
        : "-",
  paymentYear: row.paymentYear ?? "-",

  productName: row.productName ?? "-",

  warehouseId: row.warehouseId ?? "-",
  warehouseName: row.warehouseName ?? "-",
  warehouseAddress: row.warehouseAddress ?? "-",

  createdBy: row.createdBy ?? "-",
  createdDate: formatISODate(row.createdDate),
});

/**
 * Fetch Disbursement Report
 *
 * Supports:
 * - Pagination
 * - Sorting
 * - Search
 * - Financial Year
 * - District
 * - Block
 */
export const fetchDisbursementReport = async ({
  page = 0,
  size = 20,
  sortField,
  sortOrder,
  search,
  financialYear,
  districtId,
  blockId,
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

    ...(districtId
      ? {
          districtId,
        }
      : {}),

    ...(blockId
      ? {
          blockId,
        }
      : {}),
  };

  try {
    const { data: body } = await api.get(API_DISBURSEMENT_REPORT, {
      params,
      withCredentials: true,
    });
    const page = unwrapPageData(body);

    return {
      list: page.content.map(normalizeDisbursementRow),
      totalRecords: page.totalElements ?? 0,
    };
  } catch (err) {
    console.error("Fetch Disbursement Report Error:", err);

    return {
      list: [],
      totalRecords: 0,
    };
  }
};

/**
 * Fetch All Disbursement Records For Export
 */
export const fetchAllDisbursementForExport = async (options = {}) => {
  const res = await fetchDisbursementReport({
    ...options,

    // Start from first page
    page: 0,

    // Fetch all matching records
    size: 100000,
  });

  return res.list;
};
