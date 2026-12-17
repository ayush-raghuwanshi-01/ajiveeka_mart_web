import api from "./api";
import { normalizeAdminList } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// =============================
// API URLs
// =============================
const FETCH_ACTIVITY_CATEGORY_LIST = `${BASE}/department/fetchActivityCategoryList`;
const SAVE_ACTIVITY_CATEGORY = `${BASE}/department/saveActivityCategory`;
const UPDATE_ACTIVITY_CATEGORY = `${BASE}/department/updateActivityCategory`;
const FETCH_ACTIVITY_CATEGORY_BY_ID = `${BASE}/department/fetchActivityCategory`;
const FETCH_PARENT_ACTIVITY_CATEGORIES = `${BASE}/department/fetchParentActivityCategories`;

// =============================
// Sorting Map
// =============================
const SORT_FIELD_MAP = {
  index: 0,
  categoryName: 1,
  status: 2,
};

// =============================
// Response Normalizer
// =============================
const normalizeResponse = (resp) => normalizeAdminList(resp);

// =============================
// Build Params
// =============================
const buildParams = ({
  search = "",
  sortField = "index",
  sortOrder = "asc",
  page = 1,
  pageSize = 10,
} = {}) => {
  const iDisplayStart = (page - 1) * pageSize;
  const iDisplayLength = pageSize;
  const iSortCol_0 = SORT_FIELD_MAP[sortField] ?? 0;
  const sSortDir_0 = sortOrder === "desc" ? "desc" : "asc";

  return {
    sEcho: 1,
    iColumns: 4,
    iDisplayStart,
    iDisplayLength,
    sSearch: search,
    searchBoxVal: search,
    iSortCol_0,
    sSortDir_0,
    [`mDataProp_${iSortCol_0}`]: sortField,
    iSortingCols: 1,
  };
};

// =============================
// Fetch paginated category list
// =============================
export const fetchActivityCategoryList = async (options = {}) => {
  const params = buildParams(options);

  try {
    const { data } = await api.get(FETCH_ACTIVITY_CATEGORY_LIST, {
      params,
      withCredentials: true,
    });
    return normalizeResponse(data);
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

// =============================
// Fetch all categories (no pagination)
// =============================
export const fetchAllActivityCategories = async (options = {}) => {
  const first = await fetchActivityCategoryList({ ...options, page: 1, pageSize: 1 });
  const totalRecords = first.totalRecords || 0;

  if (totalRecords === 0) return [];

  const full = await fetchActivityCategoryList({
    ...options,
    page: 1,
    pageSize: totalRecords,
  });

  return full.data || [];
};

// =============================
// Save activity category
// =============================
export const saveActivityCategory = async (payload) => {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, value);
    }
  });

  try {
    const { data } = await api.post(SAVE_ACTIVITY_CATEGORY, formData, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    });

    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(data);
    if (!result.ok) {
      throw { errorMessage: result.message, message: result.message };
    }
    return { ...data, successMessage: result.message, status: true };
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

// =============================
// Fetch category by ID
// =============================
export const fetchActivityCategoryById = async (id) => {
  if (!id) throw new Error("Encrypted Category ID is required");
  try {
    const { data } = await api.get(`${FETCH_ACTIVITY_CATEGORY_BY_ID}/${id}`, {
      withCredentials: true,
    });
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    try {
      return unwrapApiResponse(data) ?? data;
    } catch {
      return data;
    }
  } catch (err) {
    console.error("Fetch Activity Category Error:", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};

// =============================
// Fetch parent activity categories
// =============================
export const fetchParentActivityCategories = async () => {
  try {
    const { data } = await api.get(FETCH_PARENT_ACTIVITY_CATEGORIES, {
      withCredentials: true,
    });
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    const payload = unwrapApiResponse(data);
    return Array.isArray(payload) ? payload : [];
  } catch (err) {
    console.error("Fetch Parent Activity Categories Error:", err);
    return [];
  }
};


export const updateActivityCategory = async (payload) => {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, value);
    }
  });

  try {
    const { data } = await api.post(UPDATE_ACTIVITY_CATEGORY, formData, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    });

    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(data);
    if (!result.ok) {
      throw { errorMessage: result.message, message: result.message };
    }
    return { ...data, successMessage: result.message, status: true };
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};
