import { toast } from "react-toastify";
import api from "./api";

/** Dual-read: ApiResponse.data or legacy bare body */
function unwrapBody(body) {
  if (body != null && typeof body === "object" && "status" in body) {
    return body.data;
  }
  return body;
}

export const fetchSanctionOrders = async (
  { page = 0, size = 10, search = "" } = {}
) => {
  try {
    const res = await api.get("/api/sanctionOrder/getSanctionOrders", {
      params: {
        page,
        size,
        search: search || null,
      },
    });

    return { ...res, data: unwrapBody(res.data) };
  } catch (error) {
    console.error("Failed to fetch sanction orders:", error);
    toast.error(
      error?.response?.data?.message || "Failed to load sanction orders"
    );
    return null;
  }
};

export const getSanctionOrderMemberDetailBySONumber = async (
  sanctionOrderNumber
) => {
  if (!sanctionOrderNumber) {
    toast.error("Invalid Sanction Order Number");
    return null;
  }

  try {
    const res = await api.get(
      "/api/sanctionOrder/getSanctionOrderMemberDetailBySONumber",
      {
        params: { sanctionOrderNumber },
      }
    );

    return { ...res, data: unwrapBody(res.data) };
  } catch (error) {
    console.error("Failed to fetch member details:", error);
    toast.error(
      error?.response?.data?.message || "Failed to load member details"
    );
    return null;
  }
};

export const pushToUnipay = async (sanctionOrderNumber) => {
  if (!sanctionOrderNumber) {
    throw new Error("Invalid Sanction Order Number");
  }

  try {
    const res = await api.post("/api/sanctionOrder/pushToUnipay", null, {
      params: { sanctionOrderNumber },
    });
    return { ...res, data: unwrapBody(res.data) };
  } catch (error) {
    console.error("Failed to push sanction order to UniPay:", error);
    throw error;
  }
};

export const buildSsoRedirectUrl = async (sanctionOrderNumber) => {
  if (!sanctionOrderNumber) {
    throw new Error("Invalid Sanction Order Number");
  }

  try {
    const res = await api.get("/api/sanctionOrder/buildSsoRedirectUrl", {
      params: { sanctionOrderNumber },
    });
    return { ...res, data: unwrapBody(res.data) };
  } catch (error) {
    console.error("Failed to build UniPay SSO redirect URL:", error);
    throw error;
  }
};

export const syncStatusFromUnipay = async (sanctionOrderNumber) => {
  if (!sanctionOrderNumber) {
    throw new Error("Invalid Sanction Order Number");
  }

  try {
    const res = await api.post("/api/sanctionOrder/syncStatusFromUnipay", null, {
      params: { sanctionOrderNumber },
    });
    return { ...res, data: unwrapBody(res.data) };
  } catch (error) {
    console.error("Failed to sync status from UniPay:", error);
    throw error;
  }
};

export const getUnipayBeneficiaryResponse = async (sanctionOrderNumber) => {
  if (!sanctionOrderNumber) {
    throw new Error("Invalid Sanction Order Number");
  }

  try {
    const res = await api.get("/api/sanctionOrder/getUnipayBeneficiaryResponse", {
      params: { sanctionOrderNumber },
    });
    return { ...res, data: unwrapBody(res.data) };
  } catch (error) {
    console.error("Failed to fetch UniPay beneficiary response:", error);
    throw error;
  }
};
