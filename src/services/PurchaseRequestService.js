import api from "./api";
import { normalizeAdminList } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// Main Product Request API
//const API_PRODUCT_LIST = `${BASE}/department/fetchProductReqListUser`;
//const API_PRODUCT_LIST = `${BASE}/api/orders/getAllOrders`;
const API_ALL_ORDERS = `${BASE}/api/orders/getAllOrders`;
const API_WAREHOUSE_ORDERS = `${BASE}/api/orders/getAllOrderItems`;

//Action
const ACTION_URL = `${BASE}/department/updateRequirementList`;

const getUserFromStorage = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

/** Normalize DataTables response (envelope or legacy root aaData) */
const normalizeResponse = (resp) => normalizeAdminList(resp);

/**
 * Build DataTables Params for Purchase Product API
 */
const buildParams = ({
  page = 1,
  pageSize = 10,
  search = "",
  status = "",
  orderStatus = "",
  itemStatus = "",
  district = "",
  block = "",
  localbody = "",
} = {}) => {
  const user = getUserFromStorage();

  console.log("localStorage user:", user);
  console.log("userId:", user?.userId);
  console.log("role:", user?.role);
  const iDisplayStart = (page - 1) * pageSize;
  const iDisplayLength = pageSize;

  // DataTables requires these fixed 17 columns
  const params = {
    sEcho: 1,
    iColumns: 17,
    sColumns: ",,,,,,,,,,,,,,,",
    iDisplayStart,
    iDisplayLength,
    sSearch: search,
    searchBoxVal: search,
    bRegex: false,
    iSortingCols: 0, // No sorting used for products by backend
    status,
    orderStatus,
    itemStatus,
    userId: user?.userId,     
    role: user?.role,
    district,
    block,
    localbody,
  };

  // Build mandatory columns mDataProp_*, sSearch_*, etc.
  for (let i = 0; i <= 16; i++) {
    params[`mDataProp_${i}`] = i === 0 ? "index" : "function";
    params[`sSearch_${i}`] = "";
    params[`bRegex_${i}`] = false;
    params[`bSearchable_${i}`] = true;
    params[`bSortable_${i}`] = false;
  }

  return params;
};
/**
 * Pick correct API URL based on role
 */
const getApiUrl = () => {
  const user = getUserFromStorage();
  const role = user?.role || "";
  return role === "ROLE_WAREHOUSE" ? API_WAREHOUSE_ORDERS : API_ALL_ORDERS;
};

/**
 * Fetch paginated list
 */
export const fetchPurchaseProductList = async (options = {}) => {
  const params = buildParams(options);
  const url = getApiUrl();

  console.log("Calling API:", url);

  try {
    const { data } = await api.get(url, {
      params,
      withCredentials: true,
    });
    console.log("data::", data);
    return normalizeResponse(data);
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

/**
 * Fetch Full Data for Export
 */
export const fetchPurchaseProductListFull = async (options = {}) => {
  const first = await fetchPurchaseProductList({
    ...options,
    page: 1,
    pageSize: 1,
  });

  const total = first.totalRecords || 0;
  if (total === 0) return [];

  const full = await fetchPurchaseProductList({
    ...options,
    page: 1,
    pageSize: total,
  });

  return full.data || [];
};

export default {
  fetchPurchaseProductList,
  fetchPurchaseProductListFull,
};
