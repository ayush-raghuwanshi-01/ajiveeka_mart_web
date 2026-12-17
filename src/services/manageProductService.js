import api from "./api";
import { normalizeAdminList } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// API endpoint
const API_FETCH_PRODUCT_LIST = `${BASE}/department/fetchProductListShow`;
const API_SAVE_PRODUCT =  `${BASE}/department/saveProduct`;
const API_EDIT_PRODUCT =  `${BASE}/department/editProduct`;
const API_FETCH_PRODUCT =  `${BASE}/department/fetchProduct`;


/** Sort mapping for DataTables */
const SORT_FIELD_MAP = {
  index: 0,
  productName: 1,
  categoryName: 2,
  defaultAmount: 3,
};

/** Normalize DataTables response */
const normalizeResponse = (resp) => normalizeAdminList(resp);

/** Build API params */
const buildParams = ({
  search = "",
  sortField = "productName",
  sortOrder = "asc",
  page = 1,
  pageSize = 10,
} = {}) => {
  const iDisplayStart = (page - 1) * pageSize;
  const iDisplayLength = pageSize;
  const iSortCol_0 = SORT_FIELD_MAP[sortField] ?? 1;
  const sSortDir_0 = sortOrder === "desc" ? "desc" : "asc";

  return {
    sEcho: 1,
    iDisplayStart,
    iDisplayLength,
    searchBoxVal: search,
    iSortCol_0,
    sSortDir_0,
    [`mDataProp_${iSortCol_0}`]: sortField,
  };
};

/** Fetch product list with pagination */
export const fetchProductList = async (options = {}) => {
  const params = buildParams(options);

  try {
    const { data } = await api.get(API_FETCH_PRODUCT_LIST, {
      params,
      withCredentials: true,
    });
    return normalizeResponse(data);
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

/** Fetch all products (for export or full list) */
export const fetchAllProducts = async (options = {}) => {
  const first = await fetchProductList({ ...options, page: 1, pageSize: 1 });
  const totalRecords = first.totalRecords || 0;
  if (totalRecords === 0) return [];
  const full = await fetchProductList({ ...options, page: 1, pageSize: totalRecords });
  return full.data || [];
};

export const saveProduct = async (productData) => {
  try {
    console.log(productData)
    const response = await api.post(`${API_SAVE_PRODUCT}`, productData, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(response.data);
    if (!result.ok) {
      return Promise.reject({ errorMessage: result.message, message: result.message });
    }
    return { ...response.data, successMessage: result.message, status: true };
  } catch (error) {
    console.error("Error saving product:", error);

    // Return server error message or fallback
    if (error.response && error.response.data) {
      return Promise.reject(error.response.data);
    } else {
      return Promise.reject({ errorMessage: "Failed to save product" });
    }
  }
};

export const editProduct = async (productData) => {
  try {
    console.log(productData)
    const response = await api.post(`${API_EDIT_PRODUCT}`, productData, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(response.data);
    if (!result.ok) {
      return Promise.reject({ errorMessage: result.message, message: result.message });
    }
    return { ...response.data, successMessage: result.message, status: true };
  } catch (error) {
    console.error("Error editing product:", error);

    if (error.response && error.response.data) {
      return Promise.reject(error.response.data);
    } else {
      return Promise.reject({ errorMessage: "Failed to edit product" });
    }
  }
};


export const fetchProduct = async (id) => {
  try {
    const { data } = await api.get(
      `${API_FETCH_PRODUCT}/${id}`,
      { withCredentials: true }
    );
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    try {
      return unwrapApiResponse(data) ?? data;
    } catch {
      return data;
    }
  } catch (err) {
    console.error("Fetch product error", err);
    return null;
  }
};

export default {
  fetchProductList,
  fetchAllProducts,
  saveProduct,
  editProduct,
  fetchProduct
};
