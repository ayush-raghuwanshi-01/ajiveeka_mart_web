// services/orderService.js

import api from "./api";

const BASE_URL = process.env.REACT_APP_API_URL;

// Fetch cancellation ID for a specific order item
export const fetchItemCancellationId = async (orderId, orderItemId) => {
    const res = await api.get(`${BASE_URL}/api/cancellation/item/${orderId}/${orderItemId}`, {
        withCredentials: true
    });
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    try {
      return unwrapApiResponse(res.data); // item_cancel_id
    } catch {
      return res.data?.data ?? null;
    }
};

// export const fetchCancellationId = async (orderId) => {
//     try {
//         const res = await axios.get(`${BASE_URL}/api/cancellation/${orderId}`, {
//             withCredentials: true,
//         });

//         // res.data is an array of IDs
//         const cancellations = res.data;
//         if (Array.isArray(cancellations) && cancellations.length > 0) {
//             return cancellations[0]; // or cancellations[cancellations.length - 1] for latest
//         }

//         return null;
//     } catch (err) {
//         console.error("Error fetching cancellation ID:", err.response?.data || err.message);
//         return null;
//     }
// };


// // Fetch cancellation ID for a given order
// export const fetchCancellationId = async (orderId) => {
//     try {
//         const res = await axios.get(`${BASE_URL}/api/cancellation/${orderId}`, {
//             withCredentials: true,
//         });
//         // Assuming API returns { cancellationId: "..." }
//         return res.data.cancellationId;
//     } catch (err) {
//         console.error("Error fetching cancellation ID:", err.response?.data || err.message);
//         return null;
//     }
// };

// const fetchCancellationId2 = async (orderId) => {
//     try {
//         const response = await axios.get(`${BASE_URL}/api/cancellation/${orderId}`, {
//             withCredentials: true,
//         });

//         // Assuming the API returns a list of cancellation IDs, pick the latest or first
//         const cancellationId = response.data[0];
//         return cancellationId;
//     } catch (err) {
//         console.error("Failed to fetch cancellation ID:", err);
//         return null;
//     }
// };