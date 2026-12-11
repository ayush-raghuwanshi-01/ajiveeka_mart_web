import { toast } from "react-toastify";
import api from "./api";

export const fetchShgPaymentDetails = async (
  { page = 0, size = 100, search = "" } = {}
) => {
  try {
    const res = await api.get("/api/shgPaymentDetails/getShgMembersPaymentDetails", {
      params: {
        page,
        size,
        search: search || null,
      },
    });

    return res;
  } catch (error) {
    console.error("Failed to fetch SHG payment details:", error);

    toast.error(
      error?.response?.data?.message || "Failed to load SHG payment details"
    );

    return null;
  }
};

export const createSanctionOrder = async (ids) => {
  try {
    const params = new URLSearchParams();

    ids.forEach((id) => params.append("orderItemIds", id));

    const res = await api.post(
      `/api/shgPaymentDetails/createSanctionOrder?${params.toString()}`
    );

    return res;
  } catch (error) {
    console.error("Create sanction failed:", error);

    toast.error(
      error?.response?.data?.message || "Failed to create sanction order"
    );

    throw error;
  }
};