// src/services/demographyService.js
import axios from "axios";

function pickFirst(obj, keys = []) {
  for (const k of keys) {
    if (obj && obj[k] != null && obj[k] !== "") return obj[k];
  }
  return undefined;
}

function extractArray(payload) {
  // Handles common wraps: aaData, data, list, result, rows
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  // ApiResponse envelope: { status, message, data: { aaData } | [...] }
  if ("status" in payload && payload.data != null) {
    return extractArray(payload.data);
  }
  const candidates = ["content", "aaData", "data", "list", "result", "rows", "items"];
  for (const c of candidates) {
    const v = payload[c];
    if (Array.isArray(v)) return v;
  }
  // sometimes payload might be {status:..., obj:[...]} or {response:{...}}
  if (payload.obj && Array.isArray(payload.obj)) return payload.obj;
  if (payload.response && Array.isArray(payload.response)) return payload.response;
  return [];
}

export async function getDistricts(params = { demography: 1, subDepartmentId: 2 }) {
  const apiBase = process.env.REACT_APP_API_URL || "";
  const url = `${apiBase}/mpmart/fetchDepartmentDemoGraphyNextLevel`;

  const res = await axios.get(url, { params});//, withCredentials: true });
  const arr = extractArray(res?.data);

  // Map flexibly to {id, name}
  const mapped = arr.map((x) => {
    const id =
      pickFirst(x, ["demographyId", "districtId", "id", "code", "value"]) ??
      pickFirst(x, ["DemographyId", "DistrictId"]);
    const name =
      pickFirst(x, ["demographyName", "districtName", "name", "label", "text"]) ??
      (id != null ? `District-${id}` : "District");

    return { id: String(id ?? ""), name: String(name ?? "") };
  });

  // Deduplicate + filter blanks
  const seen = new Set();
  const clean = mapped.filter((d) => {
    if (!d.id) return false;
    if (seen.has(d.id)) return false;
    seen.add(d.id);
    return true;
  });

  return clean;
}
