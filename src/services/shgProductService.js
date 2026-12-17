// src/services/shgProductService.js

import api from "./api";
import { unwrapApiResponse } from "../utils/apiResponse";

const API = process.env.REACT_APP_API_URL || "";

// Fetch inventory by id (storefront PDP). Normalizes ApiResponse envelope.
export const getProductByPmsId = async (pmsId) => {
  const res = await api.get(`${API}/api/inventory/${pmsId}`);
  const payload = unwrapApiResponse(res.data);
  return { ...res, data: payload ?? res.data };
};

// Fetch product master. Normalizes ApiResponse envelope.
export const getProductMasterById = async (productMasterId) => {
  const res = await api.get(
    `${API}/mpmart/fetchSHGProductDetailsValue/${productMasterId}`
  );
  const payload = unwrapApiResponse(res.data);
  return { ...res, data: payload ?? res.data };
};

/**
 * Build CSV for category filter.
 * Priority: explicit categoryCsv > subCategoryIds > categoryIds
 */
function buildCategoryCsv({
  categoryCsv,
  categoryIds = [],
  subCategoryIds = [],
}) {
  if (categoryCsv && String(categoryCsv).trim().length) {
    return String(categoryCsv).trim();
  }
  if (Array.isArray(subCategoryIds) && subCategoryIds.length) {
    return subCategoryIds.map(String).join(",");
  }
  if (Array.isArray(categoryIds) && categoryIds.length) {
    return categoryIds.map(String).join(",");
  }
  return "";
}

/**
 * Normalize one row coming from backend DTO to UI-friendly shape.
 */
function normalizeRow(row, apiBase) {
  const pmsId = row.pmsId || row.id;
  const imageUrl1 =
    row.image1 && pmsId ? `${apiBase}/mpmart/downloadImg/${pmsId}/1` : "";
  const imageUrl2 =
    row.image2 && pmsId ? `${apiBase}/mpmart/downloadImg/${pmsId}/2` : "";

  const imageUrl3 =
    row.image3 && pmsId ? `${apiBase}/mpmart/downloadImg/${pmsId}/3` : "";

  const imageUrl4 =
    row.image4 && pmsId ? `${apiBase}/mpmart/downloadImg/${pmsId}/4` : "";

  const imageUrl5 =
    row.image5 && pmsId ? `${apiBase}/mpmart/downloadImg/${pmsId}/5` : "";

  return {
    // product/supplier mapping ids
    pmsId,
    productMasterId: row.productMasterId || row.pmId,

    // names
    productName: row.productName || row.productNameHindi || "",
    productNameHindi: row.productNameHindi || "",
    categoryName: row.categoryName || "",
    categoryNameHindi: row.categoryNameHindi || "",
    subCategoryName: row.subCategoryName || "-", // if not present, show '-'

    // other product fields
    unitName: row.unitName || "",
    description: row.description || "",
    priceMSP: row.priceMSP ?? null,
    priceMRP: row.priceMRP ?? null,
    quantity: row.quantity ?? null,
    uomId: row.uomId ?? "",
    // images (original + resolved URLs)
    image1: row.image1 || "",
    image2: row.image2 || "",
    image3: row.image3 || "",
    image4: row.image4 || "",
    image5: row.image5 || "",
    imageUrl1,
    imageUrl2,
    imageUrl3,
    imageUrl4,
    imageUrl5,

    // SHG info
    shgGroupCode: row.shgGroupCode || "",
    groupName: row.groupName || "",
    mobileNo: row.mobileNo || row.newMobileNo || "",

    // Demography
    districtName: row.districtName || "",
    blockName: row.blockName || "",
    districtDemographyId: row.districtDemographyId ?? null,
    blockDemographyId: row.blockDemographyId ?? null,

    // new arrival window (strings already formatted server side)
    fromDateStr: row.fromDateStr || "",
    toDateStr: row.toDateStr || "",
    newArrivalFlag: row.newArrivalFlag || "",
  };
}

/**
 * Fetch SHG products with optional filters and server-side pagination.
 *
 * Params:
 * - categoryCsv         (string)  e.g. "12,13,14"
 * - categoryIds         (array)   fallback if categoryCsv not passed
 * - subCategoryIds      (array)   preferred over categoryIds if provided
 * - search, shg, district (string)
 * - page, size          (number)  translated to minLimit/maxLimit
 * - minLimit, maxLimit  (number)  if you want to override offset/limit directly
 */
export async function fetchSHGProductDetails({
  categoryCsv,
  categoryIds = [],
  subCategoryIds = [],
  search = "",
  shg = "",
  district = "",
  page = 0,
  size = 20,
  minLimit,
  maxLimit,
}) {
  // compute offset/limit the way backend expects
  const offset = Number.isInteger(minLimit) ? minLimit : page * size;
  const limit = Number.isInteger(maxLimit) ? maxLimit : size;

  const params = {
    minLimit: offset,
    maxLimit: limit,
  };

  const catCsv = buildCategoryCsv({ categoryCsv, categoryIds, subCategoryIds });
  if (catCsv) params.category = catCsv;
  if (search) params.search = search;
  if (shg) params.shg = shg;
  if (district) params.district = district;

  // Working alias on your server (lowercase 'd' in details)
  const urlPrimary = `${API}/mpmart/fetchSHGproductdetails`;
  // Legacy alias (in case someone wires the other one)
  const urlFallback = `${API}/mpmart/fetchSHGProductDetails`;

  // Try primary; if 404, retry fallback once.
  let resp;
  try {
    resp = await api.get(urlPrimary, { params, withCredentials: true });
  } catch (e) {
    if (e?.response?.status === 404) {
      resp = await api.get(urlFallback, { params, withCredentials: true });
    } else {
      throw e;
    }
  }

  const { unwrapPageData } = await import("../utils/apiResponse");
  // Dual-read: PageData.content, legacy aaData, or bare array
  const pageData = unwrapPageData(resp?.data);
  const rawList = Array.isArray(pageData.content) ? pageData.content : [];
  const normalized = rawList.map((row) => normalizeRow(row, API));

  return {
    list: normalized,
    minLimit: offset,
    maxLimit: limit,
    totalRecords: pageData.totalElements ?? normalized.length,
  };
}
