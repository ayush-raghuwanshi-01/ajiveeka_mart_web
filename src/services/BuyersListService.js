import api from "./api";
import { unwrapPageData } from "../utils/apiResponse";

const API_URL = `${process.env.REACT_APP_API_URL}/department/fetchBuyersList`;

const SORT_FIELD_MAP = {
  username: 1,
  name: 2,
  mobileNo: 3,
  emailId: 4,
  customerType: 5,
};

/**
 * Fetch paginated buyers list from the server
 * @param {Object} options
 * @param {string} options.search - Search keyword
 * @param {string} options.sortField - Field to sort by
 * @param {string} options.sortOrder - "asc" or "desc"
 * @param {number} options.page - Page number (1-based)
 * @param {number} options.pageSize - Number of records per page
 * @returns {Promise<{  data: Array, totalRecords: number}>}
 */
export const fetchBuyersList = async ({
  search = "",
  sortField = "name",
  sortOrder = "asc",
  page = 1,
  pageSize = 10,
}) => {
  const iSortCol_0 = SORT_FIELD_MAP[sortField] || 2;

  const params = {
    searchBoxVal: search,
    iSortCol_0,
    sSortDir_0: sortOrder,
    [`mDataProp_${iSortCol_0}`]: sortField,
    iDisplayStart: (page - 1) * pageSize,
    iDisplayLength: pageSize,
  };

  try {
    const response = await api.get(API_URL, {
      params,
      // withCredentials: true,
    });
    // Dual-read: PageData.content / legacy aaData|data
    const page = unwrapPageData(response.data);
    return {
      data: page.content || [],
      totalRecords: page.totalElements || 0,
    };
  } catch (error) {
    console.error("Error fetching buyers list:", error);
    throw error; // propagate error so calling code can handle it
  }
};

/**
 * Fetch all buyers for export
 * @param {Object} options
 * @param {string} options.search
 * @param {string} options.sortField
 * @param {string} options.sortOrder
 * @returns {Promise<Array>}
 */
export const fetchAllBuyersForExport = async ({
  search = "",
  sortField = "name",
  sortOrder = "asc",
}) => {
  try {
    // Step 1: Fetch total records
    const { totalRecords } = await fetchBuyersList({
      search,
      sortField,
      sortOrder,
      page: 1,
      pageSize: 1,
    });

    if (totalRecords === 0) return [];

    // Step 2: Fetch all data at once
    const { data } = await fetchBuyersList({
      search,
      sortField,
      sortOrder,
      page: 1,
      pageSize: totalRecords,
    });

    return data;
  } catch (error) {
    console.error("Error fetching all buyers for export:", error);
    throw error; // propagate error for calling code
  }
};

export default {
  fetchBuyersList,
  fetchAllBuyersForExport,
};
