import { toast } from "react-toastify";
import api from "./api";
import { unwrapApiResponse } from "../utils/apiResponse";

/** Dual-read: ApiResponse.data or legacy bare body */
function unwrapBody(body) {
  try {
    if (body != null && typeof body === "object" && "status" in body) {
      return unwrapApiResponse(body);
    }
  } catch {
    return body?.data ?? null;
  }
  return body;
}

export const fetchReceipts = async ({ page = 0, size = 10, search = "" } = {}) => {

    try {
        const res = await api.get("/api/receipt/getAllReceipt", {
            params: {
                page,
                size,
                search: search || null,
            },
        });
        return { ...res, data: unwrapBody(res.data) };
    } catch (error) {
        console.error("Failed to fetch data from api ", error);
    }

};

export const createReceipt = async (payload) => {
    try {
        const res = await api.post("/api/receipt/addReceipt", payload);

        toast.success("Receipt generated");
        return unwrapBody(res.data);
    } catch (error) {
        console.error("Receipt creation failed:", error);

        toast.error(
            error?.response?.data?.message || "Receipt failed to generate"
        );
        throw error; 
    }

}

export const fetchReceiptHistory = async (psmId, warehouseId) => {
  try {
    const res = await api.get("/api/receipt/getReceipt", {
      params: { psmId, warehouseId },
    });
    return unwrapBody(res.data);
  } catch (error) {
    console.error("Failed to fetch receipt history", error);
    toast.error("Failed to load history");
    throw error;
  }
};
