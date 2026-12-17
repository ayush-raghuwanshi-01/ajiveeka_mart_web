import api from "./api";
import { unwrapApiResponse, normalizeMutationResponse } from "../utils/apiResponse";

const API_BASE_URL = process.env.REACT_APP_API_URL;

export const fetchUserOrders = async (userId) => {
  const response = await api.get(
    `${API_BASE_URL}/api/orders/user/${userId}`,
    {
      withCredentials: true,
    }
  );

  try {
    const payload = unwrapApiResponse(response.data);
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.orders)) return payload.orders;
  } catch {
    // fall through to legacy dual-read
  }

  const data = response.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.orders)) return data.orders;
  return [];
};


/**
 * Updates the status of a specific order using Axios.
 * @param {number} orderId - The ID of the order.
 * @param {number} statusId - The new status ID (e.g., 3 for Cancelled).
 * @param {number} changedBy - The ID of the user performing the change.
 * @returns {Promise<object>} The OrderResponseDTO.
 */
export const updateOrderStatusInBackend = async (orderId, statusId, changedBy) => {
  const url = `${API_BASE_URL}/api/orders/${orderId}/status/${statusId}`;
  try {
    const response = await api.put(
      url,
      null,
      {
        params: {
          changedBy: changedBy,
        },
        headers: {
          'Content-Type': 'application/json',
        },
        withCredentials: true,
      }
    );

    const result = normalizeMutationResponse(response.data);
    if (!result.ok) {
      throw new Error(result.message || "Failed to update order status");
    }
    return result.data ?? response.data;

  } catch (error) {
    console.error("Axios Error updating order status:", error.response || error);

    if (error.response) {
      throw new Error(`Failed to update order status. Status: ${error.response.status}`);
    } else if (error.message) {
      throw error;
    } else {
      throw new Error("Network or request setup error during status update.");
    }
  }
};
