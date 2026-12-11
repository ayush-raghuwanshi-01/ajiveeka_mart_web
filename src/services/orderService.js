import api from "./api";

const API_BASE_URL = process.env.REACT_APP_API_URL;

export const fetchUserOrders = async (userId) => {
  const response = await api.get(
    `${API_BASE_URL}/api/orders/user/${userId}`,
    {
      withCredentials: true, // send session cookies
    }
  );

  const data = response.data;  //orders from db
  console.log("data: " + data);

  // If backend returns { data: [...] }
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.data)) return data.data;

  if (Array.isArray(data?.orders)) return data.orders;

  return []; // fallback

  // return response.data;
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
  console.log(url);
  try {
    const response = await api.put(
      url,
      null, // PUT requests often send a body, but your endpoint doesn't require one, so send null
      {
        params: { //  Axios automatically handles query parameters
          changedBy: changedBy,
        },
        headers: {
          'Content-Type': 'application/json',
          // Add auth token headers here if required (e.g., Authorization: `Bearer ${token}`)
        },
        withCredentials: true, // Equivalent to fetch's credentials: "include"
      }
    );

    // Axios automatically parses the JSON response data
    return response.data;

  } catch (error) {
    // Axios provides structured error handling (error.response, error.request)
    console.error("Axios Error updating order status:", error.response || error);

    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      throw new Error(`Failed to update order status. Status: ${error.response.status}`);
    } else {
      // Something happened in setting up the request that triggered an Error
      throw new Error("Network or request setup error during status update.");
    }
  }
};