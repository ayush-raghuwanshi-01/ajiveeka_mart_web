import api from "./api";

const BASE = process.env.REACT_APP_API_URL || "";

// APIs
const API_MEMBER_ACTIVITY_LIST = `${BASE}/department/fetchMemberActivityList`;


/** Map frontend sort fields to backend column index (example) */
const SORT_FIELD_MAP = {
  district: 0,
  block: 1,
  shgCode: 2,
  memberCode: 3,
  memberName: 4,
  categoryName: 5,
  subCategory: 6,
  activityName: 7,
};

/** Normalize DataTables response */
const normalizeResponse = (resp) => ({
  data: resp.aaData ?? resp.data ?? [],
  totalRecords: resp.iTotalRecords ?? resp.iTotalDisplayRecords ?? 0,
});

/** Build DataTables params */
const buildParams = ({
  page = 1,
  pageSize = 10,
  search = "",
  district = "",
  block = "",
  sortField = "district",
  sortOrder = "asc",
} = {}) => {
  const iDisplayStart = (page - 1) * pageSize;
  const iDisplayLength = pageSize;
  const sortCol = SORT_FIELD_MAP[sortField] ?? 0;

  const params = {
    sEcho: 1,
    iColumns: 9,
    sColumns: ",,,,,,,,",
    iDisplayStart,
    iDisplayLength,
    searchBoxVal: search,
    district,
    block,
    iSortCol_0: sortCol,
    sSortDir_0: sortOrder,
    _: new Date().getTime(),
  };

  for (let i = 0; i <= 8; i++) {
    params[`mDataProp_${i}`] = i === 0 ? "index" : `function${i}`;
    params[`sSearch_${i}`] = "";
    params[`bRegex_${i}`] = false;
    params[`bSearchable_${i}`] = true;
    params[`bSortable_${i}`] = true;
  }

  return params;
};

/** Fetch paginated activity list */
export const fetchMemberActivityListPaginated = async (options = {}) => {
  const params = buildParams(options);
  try {
    const { data } = await api.get(API_MEMBER_ACTIVITY_LIST, {
      params,
      // withCredentials: true,
    });
    return normalizeResponse(data);
  } catch (err) {
    throw err?.response?.data ?? err?.message ?? err;
  }
};

/** Fetch full activity list for export */
export const fetchMemberActivityListFull = async (options = {}) => {
  const first = await fetchMemberActivityListPaginated({
    ...options,
    page: 1,
    pageSize: 1,
  });

  const totalRecords = first.totalRecords || 0;
  if (totalRecords === 0) return [];

  const full = await fetchMemberActivityListPaginated({
    ...options,
    page: 1,
    pageSize: totalRecords,
  });
console.log("full",full);
  return normalizeResponse(full).data.map((item) => ({
    sno: item.index ?? "",
    district: item?.location?.district?.demoGraphyNameEnglish ?? "",
    block: item?.location?.block?.demoGraphyNameEnglish ?? "",
    shgCode: item.shgGroupCode ?? "",
    memberCode: item.memberCode ?? "",
    memberName: item.memberName ?? "",
    categoryName: item.categoryName ?? "",
    subCategory: item.subCategoryName ?? "",
    activityName: item.activityName ?? "",
  }));
};

export default {
  fetchMemberActivityListPaginated,
  fetchMemberActivityListFull,
  
};
