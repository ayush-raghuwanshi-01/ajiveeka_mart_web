import api from "./api";

export const getEligibleFailedPayments = async () => {
  const response = await api.get("/api/sanctionOrder/failedPayments/eligible");
  return response?.data || [];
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

  return response?.data;
};
