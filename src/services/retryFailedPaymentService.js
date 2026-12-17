import api from "./api";

/** Dual-read: ApiResponse.data or legacy bare body */
function unwrapBody(body) {
  if (body != null && typeof body === "object" && "status" in body) {
    return body.data;
  }
  return body;
}

export const getEligibleFailedPayments = async () => {
  const response = await api.get("/api/sanctionOrder/failedPayments/eligible");
  const payload = unwrapBody(response?.data);
  return Array.isArray(payload) ? payload : [];
};

export const createRetrySanctionOrder = async (payload) => {
  if (!payload?.originalSanctionOrderNumber) {
    throw new Error("Original sanction order number is required");
  }

  if (
    !Array.isArray(payload?.detailIds) ||
    payload.detailIds.length === 0
  ) {
    throw new Error("Select at least one failed beneficiary");
  }

  const requestPayload = {
    originalSanctionOrderNumber: Number(
      payload.originalSanctionOrderNumber
    ),
    detailIds: payload.detailIds.map((id) => Number(id)),
  };

  console.log("RETRY API REQUEST PAYLOAD:", requestPayload);

  const response = await api.post(
    "/api/sanctionOrder/failedPayments/retry",
    requestPayload,
    {
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  return unwrapBody(response?.data);
};
