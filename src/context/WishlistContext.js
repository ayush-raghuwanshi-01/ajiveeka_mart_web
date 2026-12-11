import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "./AuthContext";
import { fetchWishlistIds, toggleWishlistItem } from "../services/wishlistService";

export const WishlistContext = createContext();
export const useWishlist = () => useContext(WishlistContext);

// Single source of truth for wishlist hearts across cards, details and NavBar.
// Login-required: guests are sent to /login (decided in #13 plan).
export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wishlistIds, setWishlistIds] = useState([]);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlistIds([]);
      return;
    }
    try {
      const ids = await fetchWishlistIds();
      setWishlistIds((ids || []).map((x) => Number(x)));
    } catch {
      // Silent: hearts just stay empty if ids can't load.
      setWishlistIds([]);
    }
  }, [user]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const isWishlisted = useCallback(
    (inventoryId) => wishlistIds.includes(Number(inventoryId)),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (inventoryId) => {
      if (!user) {
        toast.info("Login to use wishlist");
        navigate("/login");
        return false;
      }
      const id = Number(inventoryId);
      const wasWishlisted = wishlistIds.includes(id);
      // Optimistic update, rolled back on API failure.
      setWishlistIds((prev) =>
        wasWishlisted ? prev.filter((x) => x !== id) : [...prev, id]
      );
      try {
        const data = await toggleWishlistItem(id);
        const nowWishlisted = !!data?.wishlisted;
        setWishlistIds((prev) =>
          nowWishlisted
            ? prev.includes(id)
              ? prev
              : [...prev, id]
            : prev.filter((x) => x !== id)
        );
        return nowWishlisted;
      } catch {
        setWishlistIds((prev) =>
          wasWishlisted
            ? prev.includes(id)
              ? prev
              : [...prev, id]
            : prev.filter((x) => x !== id)
        );
        toast.error("Could not update wishlist. Please try again.");
        return wasWishlisted;
      }
    },
    [user, navigate, wishlistIds]
  );

  const value = {
    wishlistIds,
    wishlistCount: wishlistIds.length,
    isWishlisted,
    toggleWishlist,
    refreshWishlist,
  };

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};
