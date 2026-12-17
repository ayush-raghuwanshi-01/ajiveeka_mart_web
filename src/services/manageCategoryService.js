import api from "./api";
import { normalizeAdminList } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// APIs
const API_CATEGORY_LIST = `${BASE}/department/fetchcategoryList`;
const API_SAVE_CATEGORY = `${BASE}/department/saveCategory`;
const API_EDIT_CATEGORY = `${BASE}/department/editCategory`;
const FETCH_PARENT_CATEGORY = `${BASE}/department/fetchParentCategories`;


/** Sort mapping for DataTables */
const SORT_FIELD_MAP = {
  index: 0,
  categoryName: 1,
  description: 2,
  metaTitle: 3,
  metaDescription: 4,
  isEnabled: 5,
};

/** Normalize DataTables response */
const normalizeResponse = (resp) => normalizeAdminList(resp);

/** Category Type options (Parent / Child) */
export const fetchCategoryTypeOptions = () => [
  { id: "", name: "All" },
  { id: "parent", name: "Parent" },
  { id: "child", name: "Child" },
];

/** Status options (Active / Inactive) */
export const fetchStatusOptions = () => [
  { id: "Active", name: "Active" },
  { id: "Inactive", name: "Inactive" },
];

/** Build API params */
const buildParams = ({
  search = "",
  sortField = "categoryName",
  sortOrder = "asc",
  page = 1,
  pageSize = 10,
  parentId = "", // Parent / Child filter
  isEnabled = "", // Active / Inactive filter
} = {}) => {
  const iDisplayStart = (page - 1) * pageSize;
  const iDisplayLength = pageSize;
  const iSortCol_0 = SORT_FIELD_MAP[sortField] ?? 1;
  const sSortDir_0 = sortOrder === "desc" ? "desc" : "asc";

  return {
    sEcho: 1,
    iDisplayStart,
    iDisplayLength,
    searchBoxVal: search, // backend expects searchBoxVal
    iSortCol_0,
    sSortDir_0,
    [`mDataProp_${iSortCol_0}`]: sortField,
    parentId, // Parent / Child filter
    status: isEnabled, // Active / Inactive filter
  };
};

/** Fetch categories with pagination */
export const fetchCategoryList = async (options = {}) => {
  const params = buildParams(options);
  try {
    const { data } = await api.get(API_CATEGORY_LIST, {
      params,
      withCredentials: true,
    });
    return normalizeResponse(data);
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

/** Fetch all categories for export */
export const fetchAllCategoriesForExport = async (options = {}) => {
  const first = await fetchCategoryList({ ...options, page: 1, pageSize: 1 });
  const totalRecords = first.totalRecords || 0;
  if (totalRecords === 0) return [];
  const full = await fetchCategoryList({ ...options, page: 1, pageSize: totalRecords });
  return full.data || [];
};

/** Fetch parent categories */
export const fetchParentCategories = async () => {
  try {
    console.log("inside service");
    const { data } = await api.get(FETCH_PARENT_CATEGORY, { withCredentials: true });
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    const payload = unwrapApiResponse(data);
    return Array.isArray(payload) ? payload : [];
  } catch (err) {
    console.error("Fetch Parent Categories Error", err);
    return [];
  }
};


export const saveCategory = async (formData) => {
  try {
    // Log FormData contents for debugging
    for (let [key, val] of formData.entries()) {
      console.log("FORMDATA:", key, val);
    }

    const { data } = await api.post(API_SAVE_CATEGORY, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      withCredentials: true,
    });

    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(data);
    if (!result.ok) {
      throw { errorMessage: result.message, message: result.message };
    }
    return { ...data, successMessage: result.message, status: true };
  } catch (error) {
    console.error("Save Category Error:", error);
    throw error?.response?.data ?? error.message;
  }
};

export const editCategory = async (formData) => {
  try {
    for (let [key, val] of formData.entries()) {
      console.log("FORMDATA:", key, val);
    }

    const { data } = await api.post(API_EDIT_CATEGORY, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      withCredentials: true,
    });

    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(data);
    if (!result.ok) {
      throw { errorMessage: result.message, message: result.message };
    }
    return { ...data, successMessage: result.message, status: true };
  } catch (err) {
    console.error("Edit Category Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};


export default {
  fetchCategoryList,
  fetchAllCategoriesForExport,
  fetchCategoryTypeOptions,
  fetchStatusOptions,
  saveCategory,
  editCategory,
  fetchParentCategories,
};
