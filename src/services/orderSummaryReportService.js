import api from "./api";
import { unwrapPageData } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// API
const API_ORDER_SUMMARY = `${BASE}/reports/orderSummary`;

/** Order Status List (BACKEND MAPPING) */
export const orderStatusList = [
  { id: 1, name: "Pending" },
  { id: 2, name: "Confirmed" },
  { id: 3, name: "Processing" },
  { id: 4, name: "Shipped" },
  { id: 5, name: "Delivered" },
  { id: 6, name: "Cancelled" },
  { id: 7, name: "Returned" },
  { id: 8, name: "Refund Request Raised" },
  { id: 9, name: "Refund Completed" },
];

/** Status code → label */
const getOrderStatusLabel = (statusCode) => {
  const status = orderStatusList.find((s) => s.id === Number(statusCode));
  return status ? status.name : "-";
};

/** Safe Date Formatter */
/** Safe Date Formatter */
const formatISODate = (dateString) => {
  if (!dateString) return "-";
  const [year, month, day] = dateString.split("T")[0].split("-");
  return `${day}-${month}-${year}`;
};

/** Normalize API Row */
const normalizeOrderSummaryRow = (row) => ({
  // orderId: row.orderNumber ?? "-",
  // orderNumber: row.orderNumber ?? "-",
  // orderDate: formatISODate(row.orderDate),
  // customerName: row.customerName ?? "-",
  // productName: row.productName ?? "-",
  // quantity: row.quantity ?? 0,
  // orderAmount: row.orderAmount ?? 0,
  // paymentMode: row.paymentMode || "-",

  // // ✅ IMPORTANT PART
  // orderStatusCode: row.orderStatus,
  // orderStatus: getOrderStatusLabel(row.orderStatus),

  // refundStatus: row.refundStatus ?? "-",
  // cancelReason: row.cancelledReasonreturnReason || "-",
  // totalRevenue: row.orderAmount ?? 0,
  // __raw: row,
  itemId: row.orderItemId ?? "-",
  orderId: row.orderId ?? "-",
  orderNumber: row.orderNumber ?? "-",
  orderDate: formatISODate(row.orderDate),
  customerName: row.customerName ?? "-",
  productName: row.productName ?? "-",
  quantity: row.quantity ?? 0,

  itemAmount: row.itemAmount ?? 0,
  totalRevenue: row.itemAmount ?? 0,

  paymentMode:
    row.paymentMode === 1
      ? "COD"
      : row.paymentMode === 2
      ? "Online"
      : "-",

  itemStatus: row.itemStatus ?? "-",

  refundStatus: row.refundStatus ?? "-",
  cancelReason: row.cancelledReasonreturnReason || "-",
  otherReason: row.otherReason ?? "",
});

/** Fetch API */
export const fetchOrderSummaryReport = async ({
  page = 0,
  size = 20,
  sortField,
  sortOrder,
  orderStatus,
  orderId,
  orderNumber,
  fyId, // <-- added financial year filter
} = {}) => {
  const params = {
    page,
    size,
    ...(sortField && sortOrder ? { sort: `${sortField},${sortOrder}` } : {}),
    ...(orderStatus ? { orderStatus } : {}),
    ...(orderId ? { orderId } : {}),
    ...(orderNumber ? { search: orderNumber } : {}),
    ...(fyId !== null &&
    fyId !== undefined &&
    fyId !== "" &&
    Number.isFinite(Number(fyId))
      ? { fyId: Number(fyId) }
      : {}),
  };

  try {
    const { data: body } = await api.get(API_ORDER_SUMMARY, {
      params,
      withCredentials: true,
    });
    const page = unwrapPageData(body);

    return {
      list: page.content.map(normalizeOrderSummaryRow),
      totalRecords: page.totalElements ?? 0,
    };
  } catch (err) {
    console.error("Fetch Order Summary Error:", err);
    return { list: [], totalRecords: 0 };
  }
};

/** Export */
export const fetchAllOrderSummaryForExport = async (options = {}) => {
  const res = await fetchOrderSummaryReport({
    ...options,
    page: 0,
    size: 100000,
  });
  return res.list;
};
