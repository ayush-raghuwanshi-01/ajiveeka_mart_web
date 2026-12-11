import api from "./api";

// Wishlist API (#13) — login-required, keyed by inventoryId.
// api client attaches the session token automatically.
export const fetchWishlistIds = async () => {
  const res = await api.get("/api/wishlist/ids");
  return res.data?.data ?? [];
};

export const fetchWishlistItems = async () => {
  const res = await api.get("/api/wishlist");
  return res.data?.data ?? [];
};

export const toggleWishlistItem = async (inventoryId) => {
  const res = await api.post("/api/wishlist/toggle", { inventoryId });
  return res.data?.data; // { inventoryId, wishlisted }
};

export const removeWishlistItem = async (inventoryId) => {
  const res = await api.delete(`/api/wishlist/${inventoryId}`);
  return res.data?.data;
};
