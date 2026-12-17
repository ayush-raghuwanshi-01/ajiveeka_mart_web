/**
 * Standard API envelope: { status: boolean, message, data }.
 * Used by storefront and admin.
 */

export function isApiSuccess(body) {
  if (Array.isArray(body)) return true;
  if (!body || typeof body !== "object") return false;
  if (!("status" in body)) return true; // non-envelope passthrough
  return body.status === true;
}

export function unwrapApiResponse(body) {
  if (body == null) return null;
  if (Array.isArray(body)) return body;
  if (typeof body !== "object") return body;

  if ("status" in body) {
    if (!isApiSuccess(body)) {
      const err = new Error(body.message || "Request failed");
      err.apiResponse = body;
      throw err;
    }
    return "data" in body ? body.data : null;
  }

  return body;
}

/** Pincode: requires boolean status; payload under data */
export function unwrapPincodeLookup(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "Invalid pincode", payload: null };
  }
  if (body.status !== true) {
    return { ok: false, message: body.message || "Invalid pincode", payload: null };
  }
  const payload =
    body.data && typeof body.data === "object" && !Array.isArray(body.data)
      ? body.data
      : null;
  if (!payload) {
    return { ok: false, message: body.message || "Invalid pincode", payload: null };
  }
  return { ok: true, message: body.message, payload };
}

/** Page list: envelope.data.content (or data as array) */
export function unwrapPageContent(body) {
  const payload = unwrapApiResponse(body);
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.content)) return payload.content;
  return [];
}

/**
 * Admin report page payload.
 * Dual-read: enveloped PageData, or legacy bare Spring Page at root.
 */
export function unwrapPageData(body) {
  if (!body || typeof body !== "object") {
    return { content: [], totalElements: 0, totalPages: 0, page: 0, size: 0 };
  }
  let payload = body;
  if ("status" in body) {
    payload = unwrapApiResponse(body) || {};
  }
  if (Array.isArray(payload)) {
    return {
      content: payload,
      totalElements: payload.length,
      totalPages: 1,
      page: 0,
      size: payload.length,
    };
  }
  const content = Array.isArray(payload.content)
    ? payload.content
    : Array.isArray(payload.aaData)
      ? payload.aaData
      : Array.isArray(payload.data)
        ? payload.data
        : [];
  return {
    content,
    totalElements:
      payload.totalElements ??
      payload.iTotalDisplayRecords ??
      payload.iTotalRecords ??
      payload.totalRecords ??
      content.length,
    totalPages: payload.totalPages ?? 1,
    page: payload.page ?? payload.number ?? 0,
    size: payload.size ?? content.length,
  };
}

/**
 * Admin list/page payload.
 * Dual-read (newest → oldest):
 * - Shape A: envelope.data = [...]
 * - Shape B: envelope.data = { content, totalElements, ... }
 * - Legacy: envelope.data.{aaData,iTotalRecords} or root aaData
 */
export function unwrapDataTable(body) {
  if (!body || typeof body !== "object") {
    return { aaData: [], iTotalRecords: 0, iTotalDisplayRecords: 0 };
  }

  let table = body;
  if ("status" in body && body.status === true && Array.isArray(body.data)) {
    return {
      aaData: body.data,
      iTotalRecords: body.data.length,
      iTotalDisplayRecords: body.data.length,
    };
  }
  if ("status" in body && body.status === true && body.data && typeof body.data === "object") {
    table = body.data;
  }

  const aaData = Array.isArray(table.content)
    ? table.content
    : Array.isArray(table.aaData)
      ? table.aaData
      : Array.isArray(table.data)
        ? table.data
        : Array.isArray(table)
          ? table
          : [];

  const total =
    table.totalElements ??
    table.iTotalDisplayRecords ??
    table.iTotalRecords ??
    table.totalRecords ??
    aaData.length;

  return {
    aaData,
    iTotalRecords: total,
    iTotalDisplayRecords: total,
    sEcho: table.sEcho,
    content: aaData,
    totalElements: total,
    totalPages: table.totalPages,
    page: table.page ?? table.number,
    size: table.size,
  };
}

/** Shared admin list normalize used by manage* and department services */
export function normalizeAdminList(resp) {
  const table = unwrapDataTable(resp);
  return {
    data: table.content || table.aaData || [],
    totalRecords: table.totalElements ?? table.iTotalRecords ?? table.iTotalDisplayRecords ?? 0,
  };
}

/**
 * Mutation/CUD response dual-read:
 * - New: { status, message, data }
 * - Legacy ResponseObject: { successMessage } / { errorMessage }
 */
export function normalizeMutationResponse(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "Request failed", data: null };
  }
  if ("status" in body) {
    return {
      ok: body.status === true,
      message: body.message || (body.status === true ? "Success" : "Request failed"),
      data: "data" in body ? body.data : null,
    };
  }
  if (body.errorMessage) {
    return { ok: false, message: body.errorMessage, data: null };
  }
  if (body.successMessage) {
    return { ok: true, message: body.successMessage, data: body };
  }
  return { ok: true, message: body.message || "Success", data: body };
}
