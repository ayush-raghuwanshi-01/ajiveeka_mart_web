import api from '../services/api';
import { normalizeAdminList } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

const API_ACTIVITY_LIST = `${BASE}/department/fetchActivityListShow`;
const FETCH_ACTIVITY_CATEGORIES = `${BASE}/department/fetchActivityCategories`;
const FETCH_ACTIVITY_SUBCATEGORIES = `${BASE}/department/fetchActivitySubCategories`;
const SAVE_ACTIVITY = `${BASE}/department/saveActivity`;
const EDIT_ACTIVITY = `${BASE}/department/editActivity`;
const EDIT_FETCH = `${BASE}/department/fetchActivity`;
const SORT_FIELD_MAP = {
  index: 0,
  activityName: 1,
  categoryId: 2,
  subCategoryId: 3,
  status: 4,
};

const normalizeResponse = (resp) => normalizeAdminList(resp);

const buildParams = ({
  search = "",
  sortField = "activityName",
  sortOrder = "asc",
  page = 1,
  pageSize = 10,
  status = "",
  emailId = "",
} = {}) => {
  const iDisplayStart = (page - 1) * pageSize;
  const iDisplayLength = pageSize;
  const iSortCol_0 = SORT_FIELD_MAP[sortField] ?? 1;
  const sSortDir_0 = sortOrder === "desc" ? "desc" : "asc";

  return {
    sEcho: 1,
    iDisplayStart,
    iDisplayLength,
    sSearch: search,
    searchBoxVal: search,
    status,
    emailId,
    iSortCol_0,
    sSortDir_0,
    [`mDataProp_${iSortCol_0}`]: sortField,
    iSortingCols: 1,
  };
};

/** Fetch paginated activities */
const fetchActivityList = async (options = {}) => {
  const params = buildParams(options);
  try {
    const { data } = await api.get(API_ACTIVITY_LIST, {
      params,
      withCredentials: true,
    });
    return normalizeResponse(data);
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

/** Fetch all activities for export */
const fetchAllActivitiesForExport = async (options = {}) => {
  const first = await fetchActivityList({ ...options, page: 1, pageSize: 1 });
  const totalRecords = first.totalRecords || 0;
  if (totalRecords === 0) return [];
  const full = await fetchActivityList({ ...options, page: 1, pageSize: totalRecords });
  return full.data || [];
};

/** Fetch activity categories */
const fetchActivityCategories = async () => {
  try {
    const { data } = await api.get(FETCH_ACTIVITY_CATEGORIES, { withCredentials: true });
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    const payload = unwrapApiResponse(data);
    return Array.isArray(payload) ? payload : [];
  } catch (err) {
    console.error("Fetch Activity Categories Error", err);
    return [];
  }
};

/** Fetch activity subcategories */
export const fetchActivitySubCategories = async (categoryId) => {
  if (!categoryId) throw new Error("Category ID is required");

  try {
    const id = Number(categoryId);
    if (isNaN(id)) throw new Error("Category ID must be a number");

    const { data } = await api.get(
      `${FETCH_ACTIVITY_SUBCATEGORIES}/${id}`,
      { withCredentials: true }
    );

    const { unwrapApiResponse } = await import("../utils/apiResponse");
    const payload = unwrapApiResponse(data);
    console.log("Subcategories fetched:", payload);
    return Array.isArray(payload) ? payload : [];
  } catch (err) {
    console.error("Fetch Activity Subcategories Error", err);
    return [];
  }
};
export const saveActivity = async (payload) => {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, value);
    }
  });

  const { data } = await api.post(
    `${SAVE_ACTIVITY}`,
    formData,
    {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    }
  );

  const { normalizeMutationResponse } = await import("../utils/apiResponse");
  const result = normalizeMutationResponse(data);
  if (!result.ok) {
    throw { errorMessage: result.message, message: result.message };
  }
  return { ...data, successMessage: result.message, status: true };
};


export const fetchActivityById = async (id) => {
  try {
    const response = await api.get(`${EDIT_FETCH}/${id}`);
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    // dual-read: envelope.data or legacy bare bean
    try {
      return unwrapApiResponse(response.data) ?? response.data;
    } catch {
      return response.data;
    }
  } catch (error) {
    console.error("Error fetching activity:", error);
    throw error;
  }
};

/** Edit existing activity using FormData */
export const editActivity = async (payload) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, value);
    }
  });

  try {
    const { data } = await api.post(EDIT_ACTIVITY, formData, {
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

export default {
  fetchActivityList,
  fetchAllActivitiesForExport,
  fetchActivityCategories,
  fetchActivitySubCategories,
  saveActivity,
  editActivity,
  fetchActivityById,
};
