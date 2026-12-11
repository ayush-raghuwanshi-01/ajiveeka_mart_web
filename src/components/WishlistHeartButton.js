import React from "react";
import { FaHeart } from "react-icons/fa";
import { useWishlist } from "../context/WishlistContext";

// Heart toggle used on product cards (#13). Filled pink = wishlisted.
// Stops propagation so card click (open details) does not fire.
function WishlistHeartButton({ inventoryId, style }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const active = isWishlisted(inventoryId);

  const handleClick = (e) => {
    e.stopPropagation();
    toggleWishlist(inventoryId);
  };

  return (
    <button
      type="button"
      aria-label="Wishlist"
      onClick={handleClick}
      style={{
        position: "absolute",
        top: 8,
        right: 8,
        zIndex: 4,
        width: 34,
        height: 34,
        borderRadius: "50%",
        border: "none",
        background: "#fff",
        boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        ...style,
      }}
    >
      <FaHeart color={active ? "#e91e63" : "#ccc"} size={16} />
    </button>
  );
}

export default WishlistHeartButton;
