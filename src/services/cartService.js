import api from "./api";

const API_BASE_URL = process.env.REACT_APP_API_URL;

export const updateCart = (cartId, quantity, totalPrice) => {
  return api.put(`${API_BASE_URL}/cart/${cartId}`, {
    quantity,
    totalPrice
  });
};

/**
 * Merge guest localStorage cart into server cart (Flutter app parity).
 * - Empty guest cart → true (nothing to sync)
 * - mergeCart status true → clear local cart, return true
 * - fail / status false → keep local cart, return false (caller must NOT commit login)
 *
 * Requires authToken already in sessionStorage (same as app passing loginToken).
 */
export const mergeGuestCartAfterLogin = async () => {
  let guestCart = null;
  try {
    guestCart = JSON.parse(localStorage.getItem("cart"));
  } catch (e) {
    console.error("Guest cart parse error:", e);
    return false;
  }

  if (!guestCart?.items?.length) {
    return true;
  }

  const dto = {
    items: guestCart.items.map((i) => ({
      inventoryId: i.inventoryId || i.id,
      quantity: i.quantity,
    })),
  };

  try {
    const r = await api.post(`${API_BASE_URL}/mpmart/mergeCart`, dto);
    if (r.data?.status) {
      localStorage.removeItem("cart");
      return true;
    }
    console.error("mergeCart failed:", r.data?.message);
    return false;
  } catch (err) {
    console.error("Error syncing cart:", err);
    return false;
  }
};
