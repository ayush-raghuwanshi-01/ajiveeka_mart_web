// Simple fetch helpers with JSON + credentials
import api from "./api";

const API_BASE = process.env.REACT_APP_API_URL;

// async function httpGet(path, { params, signal } = {}) {
//   const url = new URL(`${API_BASE}${path}`);
//   if (params) Object.keys(params).forEach(k => {
//     if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
//       url.searchParams.append(k, params[k]);
//     }
//   });
//   const res = await fetch(url.toString(), { credentials: "include", signal });
//   if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
//   return res.json();
// }

// async function httpPost(path, body) {
//   const url = `${API_BASE}${path}`;
//   const res = await fetch(url, {
//     method: "POST",
//     credentials: "include",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify(body || {})
//   });
//   if (!res.ok) throw new Error(`POST ${url} failed: ${res.status}`);
//   return res.json();
// }

async function httpGet(path, { params, signal } = {}) {
  const cleanParams = {};
  if (params) Object.keys(params).forEach(k => {
    if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
      cleanParams[k] = params[k];
    }
  });
  const res = await api.get(path, { params: cleanParams, signal });
  return res.data;
}

async function httpPost(path, body) {
  const res = await api.post(path, body || {}, {
    headers: { "Content-Type": "application/json" },
  });
  return res.data;
}

export { httpGet, httpPost, API_BASE };
