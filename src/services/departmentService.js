import api from "./api";
import { normalizeAdminList, unwrapDataTable } from "../utils/apiResponse";

const BASE = process.env.REACT_APP_API_URL || "";

// Main listing API (DataTables format)
const API_URL = `${BASE}/department/fetchMyDepartmentUser`;

// District dropdown API
const API_DISTRICT = `${BASE}/department/fetchDistrictDemography`;

// Office dropdown API
const API_OFFICE = `${BASE}/department/fetchDepartmentOffice`;

// Add Department User API
const API_ADD_USER = `${BASE}/department/addDepartmentUser`;

// New API endpoint
const API_UPDATE_USER_STATUS = `${BASE}/department/activeInactiveUser`;

/** Map frontend sort field -> backend column index */
const SORT_FIELD_MAP = {
  username: 1,
  name: 2,
  mobileNo: 3,
  emailId: 4,
  district: 5,
  block: 6,
  localbody: 7,
  educationblock: 8,
  department: 9,
  designation: 10,
  status: 11,
};

/** Normalize DataTables response */
const normalizeResponse = (resp) => normalizeAdminList(resp);

/** Build API params */
const buildParams = ({
  search = "",
  sortField = "name",
  sortOrder = "asc",
  page = 1,
  pageSize = 10,
  status = "",
  district = "",
  block = "",
  localbody = "",
  educationalBlock = "",
} = {}) => {
  const iDisplayStart = (page - 1) * pageSize;
  const iDisplayLength = pageSize;
  const iSortCol_0 = SORT_FIELD_MAP[sortField] || 2;
  const sSortDir_0 = sortOrder === "desc" ? "desc" : "asc";

  return {
    sEcho: 1,
    iDisplayStart,
    iDisplayLength,
    sSearch: search,
    searchBoxVal: search,
    iSortCol_0,
    sSortDir_0,
    [`mDataProp_${iSortCol_0}`]: sortField,
    status,
    district,
    block,
    localbody,
    educationblock: educationalBlock,
  };
};

/** Fetch paginated users */
export const fetchDepartmentUsers = async (options = {}) => {
  const params = buildParams(options);
  try {
    const { data } = await api.get(API_URL, { params});//, withCredentials: true });
    return normalizeResponse(data);
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

/** Fetch all users for export */
export const fetchAllDepartmentUsersForExport = async (options = {}) => {
  const first = await fetchDepartmentUsers({ ...options, page: 1, pageSize: 1 });
  const totalRecords = first.totalRecords || 0;
  if (totalRecords === 0) return [];
  const full = await fetchDepartmentUsers({ ...options, page: 1, pageSize: totalRecords });
  return full.data || [];
};

/** Fetch district dropdown */
export const fetchDistrictDemography = async (
  params = { demography: 1, subDepartmentId: 2 }
) => {
  try {
    const { data } = await api.get(API_DISTRICT, {
      params,
      // withCredentials: true,
    });

    const { unwrapApiResponse } = await import("../utils/apiResponse");
    try {
      const payload = unwrapApiResponse(data);
      if (Array.isArray(payload)) return payload;
    } catch {
      /* fall through to dual-read */
    }
    return unwrapDataTable(data).aaData || [];
  } catch (err) {
    console.error("District Fetch Error", err);
    return [];
  }
};


export const fetchOffice = async (districtId, subDepartmentId = 2) => {
  try {
    const { data } = await api.get(API_OFFICE, {
      params: {
        demography: districtId, // pass selected district ID
        subDepartmentId,
      },
      withCredentials: true,
    });
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    const payload = unwrapApiResponse(data);
    return Array.isArray(payload) ? payload : [];
  } catch (err) {
    console.error("Office Fetch Error", err);
    return [];
  }
};



/** Add Department User */
export const addDepartmentUser = async (userData) => {
  try {
    const { data } = await api.post(API_ADD_USER, userData, {
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    });
    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(data);
    if (!result.ok) {
      throw { errorMessage: result.message, message: result.message };
    }
    return { ...data, successMessage: result.message, status: true };
  } catch (err) {
    console.error("Add Department User Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};

/** Static Status options */
export const fetchStatusOptions = () => [
  { id: "Active", name: "Active" },
  { id: "Inactive", name: "Inactive" },
];



/** Update user's active/inactive status */
export const updateUserStatus = async (status, username) => {
  try {
    const { data } = await api.get(API_UPDATE_USER_STATUS, {
      params: { status, username },
      withCredentials: true,
    });
    const { normalizeMutationResponse } = await import("../utils/apiResponse");
    const result = normalizeMutationResponse(data);
    if (!result.ok) {
      throw { errorMessage: result.message, message: result.message };
    }
    return { ...data, successMessage: result.message, status: true };
  } catch (err) {
    console.error("Update User Status Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};


export default {
  fetchDepartmentUsers,
  fetchAllDepartmentUsersForExport,
  fetchDistrictDemography,
  fetchOffice,
  addDepartmentUser, 
  fetchStatusOptions,
   updateUserStatus, 
};
