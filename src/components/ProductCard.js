import React, { useMemo, useState } from "react";
import { Card, Badge, Button, Offcanvas } from "react-bootstrap";
import {
  FaShoppingCart,
  FaStar,
  FaStarHalfAlt,
  FaRegStar,
  FaEye,
  FaChevronLeft,
  FaChevronRight,
  FaUsers,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "./ProductCard.css";
import { useAuth } from "../context/AuthContext";
import ProductQuickView from "./ProductQuickView";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useDispatch } from "react-redux";
import { addToCart, fetchCartFromBackend } from "../store/cartSlice";
import WishlistHeartButton from "./WishlistHeartButton";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import api from "../services/api";
import {
  getAmazonSearchUrl,
  getFlipkartSearchUrl,
  openMarketplaceSearch,
} from "../utils/marketplaceLinks";
const API_BASE_URL = process.env.REACT_APP_API_URL;
const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_URL;
const DEFAULT_IMG = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;
function ProductCard({
  id,
  productId,
  name,
  category,
  // price,
    salePrice,
  mrpWithGst,
  hasDiscount,
  discountPercent,
  quantityAvailable = 0,
  image,          // ✅ backward compatible (single image)  
  cgst = 0,
  sgst = 0,
  igst = 0,
  gstCgstAmount = 0,
  gstSgstAmount = 0,
  gstIgstAmount = 0,
  gstTotalAmount = 0,
   images = [],    // ✅ NEW: multiple images support
  rating = 0,
  reviews = 0,
  shgGroupName,
  districtName,
  onAddToCart,
  className = "",
}) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [showDrawer, setShowDrawer] = useState(false);
  const dispatch = useDispatch();

  // ✅ Build image list (priority: images[] -> image -> fallback)
  const safeImages = useMemo(() => {
    const cleaned = (images || []).filter((x) => !!x && String(x).trim().length > 0);

    if (cleaned.length > 0) return cleaned;

    if (image && String(image).trim().length > 0) return [image];

    return [DEFAULT_IMG];
  }, [images, image]);

  // ✅ slider index
  const [imgIdx, setImgIdx] = useState(0);

  // Reset index if image list changes
  React.useEffect(() => {
    setImgIdx(0);
  }, [safeImages.length]);

  const canSlide = safeImages.length > 1;

  const prevImage = (e) => {
    e.stopPropagation();
    setImgIdx((p) => (p - 1 + safeImages.length) % safeImages.length);
  };

  const nextImage = (e) => {
    e.stopPropagation();
    setImgIdx((p) => (p + 1) % safeImages.length);
  };

  // ⭐ Rating Stars
  const renderStars = () => {
    const stars = [];
   const numericRating = Number(rating) || 0;

for (let i = 1; i <= 5; i++) {
  if (numericRating >= i)
    stars.push(<FaStar key={i} className="text-warning me-1" />);
  else if (numericRating >= i - 0.5)
    stars.push(<FaStarHalfAlt key={i} className="text-warning me-1" />);
  else
    stars.push(<FaRegStar key={i} className="text-warning me-1" />);
}
    return stars;
  };

  const handleCardClick = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    setTimeout(() => {
      navigate(`/productdetails/${id}`);
    }, 150);
  };

  const handleAddToCartClick = (e) => {
    e.stopPropagation();

    if (quantityAvailable <= 0) {
    toast.error("This product is out of stock");
    return;
  }

    addToCartHandler();
  };

  const handleViewDetails = (e) => {
    e.stopPropagation();
    setShowDrawer(true);
  };

  const addToCartHandler = async () => {
    const isLoggedIn = !!localStorage.getItem("user"); // Check login
    const activeImage = safeImages?.[imgIdx] || safeImages?.[0] || DEFAULT_IMG;

    // ----------------------------- Guest Mode -----------------------------
    if (!isLoggedIn) {
      dispatch(
  addToCart({
    inventoryId: id,
    name,
    category,
          // price: Number(String(price).replace("₹", "")),
          price: salePrice,

    image: activeImage,
    quantity: 1,

    // ✅ GST SNAPSHOT
    cgst,
    sgst,
    igst,
    gstCgstAmount,
    gstSgstAmount,
    gstIgstAmount,
    gstTotalAmount,
  })
);

      Swal.fire({
        icon: "success",
        title: "Added to Cart",
        text: "Product added successfully!",
        confirmButtonText: "OK",
        confirmButtonColor: "#ff1493",
      });
      return;
    } else {
      // ----------------------------- Logged-in Mode -----------------------------
      try {
        const response = await api.post(
          `${API_BASE_URL}/mpmart/addToCart`,
          { inventoryId: id, quantity: 1 },
          { withCredentials: true }
        );

        const { status, message, data } = response.data;
console.log("data::",data)
        if (status === true) {
          dispatch(addToCart({ ...data, image: activeImage }));

          Swal.fire({
            icon: "success",
            title: "Added to Cart",
            text: message,
            confirmButtonText: "OK",
            confirmButtonColor: "#ff1493",
          });
        } else {
          // backend controlled error
          toast.error(message || "Unable to add item.");
        }

      } catch (error) {
        // --------- Network / Auth / Unexpected errors ----------
        if (error.response) {
          const httpStatus = error.response.status;

          if (httpStatus === 401 || httpStatus === 403) {
            toast.error("Please login to add items to cart");
            return;
          }

          if (httpStatus === 400) {
            //toast.error("Cannot add item: invalid request");
            toast.error(error.response.data?.message);
            return;
          }
          
        }

        // --------- Offline fallback (INTENTIONAL) ----------
        dispatch(
          addToCart({
            id,
            name,
            category,
            // price: Number(String(price).replace("₹", "")),
            price: salePrice,
 
            image: activeImage
              ? `${activeImage}`
              : `${IMAGE_BASE_URL}/no-image-available.png`,
            quantity: 1,
          })
        );

        toast.info("🛒 Added to cart (Offline Mode)");
      }

      // try {
      //   const response = await api.post(
      //     `${API_BASE_URL}/mpmart/addToCart`,
      //     { inventoryId: id, quantity: 1 },
      //     { withCredentials: true }
      //   );

      //   if (response.status === 200 || response.status === 201) {
      //     const cartDto = response.data;

      //     // Dispatch only once
      //     dispatch(addToCart({ ...cartDto, image: activeImage }));

      //     Swal.fire({
      //       icon: "success",
      //       title: "Added to Cart",
      //       text: "Product added successfully!",
      //       confirmButtonText: "OK",
      //       confirmButtonColor: "#ff1493",
      //     });
      //   }
      // } catch (error) {
      //   // Handle backend errors gracefully
      //   if (error.response) {
      //     const status = error.response.status;
      //     let message = "Something went wrong";

      //     if (status === 400) message = "Cannot add item: quantity exceeds available stock";
      //     else if (status === 401 || status === 403) message = "Please login to add items to cart";
      //     else if (typeof error.response.data === "string" && error.response.data.length > 0) {
      //       message = error.response.data;
      //     }

      //     toast.error(message);
      //     return; // Do NOT add to Redux
      //   }

      //   // Network errors → fallback offline mode
      //   dispatch(
      //     addToCart({
      //       id,
      //       name,
      //       category,
      //       price: Number(String(price).replace("₹", "")),
      //       image: activeImage
      //         ? `${activeImage}`
      //         : `${IMAGE_BASE_URL}/no-image-available.png`,
      //       quantity: 1,
      //     })
      //   );
      //   toast.info("🛒 Added to cart (Offline Mode)");
      // }
    }
  };

  return (
    <>
      <Card
        className={`h-100 product-card shadow-sm border-0 ${className}`}
        onClick={handleCardClick}
      >
        {category && (
          <Badge
            pill
            bg="light"
            text="dark"
            className="position-absolute top-0 start-0 m-2 shadow-sm category-badge"
          >
            {category}
          </Badge>
        )}

        {/* Product Image + ✅ Slider */}
        <div className="product-img-wrapper" style={{ position: "relative" }}>
          <Card.Img
            variant="top"
            src={safeImages[imgIdx]}
            className="product-img"
            alt={name}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = DEFAULT_IMG;
            }}
          />
          <WishlistHeartButton inventoryId={id} />
          {quantityAvailable <= 0 && (
            <div
              style={{
                position: "absolute",
                top: 10,
                right: 50,
                background: "#dc3545",
                color: "#fff",
                padding: "4px 8px",
                fontSize: "0.75rem",
                borderRadius: "6px",
                zIndex: 3,
                fontWeight: "600"
              }}
            >
              {t("ui.outOfStock")}
            </div>
          )}


          {/* ✅ Left/Right buttons if multiple */}
          {canSlide && (
            <>
              <Button
                variant="light"
                size="sm"
                onClick={prevImage}
                className="img-nav-btn img-nav-left"
                style={{
                  position: "absolute",
                  left: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  borderRadius: "50%",
                  padding: "6px 8px",
                  opacity: 0.9,
                  zIndex: 2,
                }}
              >
                <FaChevronLeft />
              </Button>

              <Button
                variant="light"
                size="sm"
                onClick={nextImage}
                className="img-nav-btn img-nav-right"
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  borderRadius: "50%",
                  padding: "6px 8px",
                  opacity: 0.9,
                  zIndex: 2,
                }}
              >
                <FaChevronRight />
              </Button>

              {/* ✅ Dots */}
              <div
                style={{
                  position: "absolute",
                  bottom: 8,
                  left: 0,
                  right: 0,
                  textAlign: "center",
                  zIndex: 2,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {safeImages.map((_, i) => (
                  <span
                    key={i}
                    onClick={() => setImgIdx(i)}
                    style={{
                      display: "inline-block",
                      width: 6,
                      height: 6,
                      borderRadius: 10,
                      margin: "0 3px",
                      background: i === imgIdx ? "#111" : "#bbb",
                      opacity: 0.85,
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Product Details */}
        <Card.Body className="d-flex flex-column text-dark">
          <Card.Title className="fw-semibold text-truncate product-title">
            {name}
          </Card.Title>

          {(shgGroupName || districtName) && (
            <div className="product-shg-chip" title={[shgGroupName, districtName].filter(Boolean).join(" · ")}>
              <FaUsers size={11} style={{ flexShrink: 0, color: "#1a7a4a" }} />
              {shgGroupName && <span className="product-shg-chip-name">{shgGroupName}</span>}
              {shgGroupName && districtName && <span className="product-shg-chip-sep">·</span>}
              {districtName && <span className="product-shg-chip-dist">{districtName}</span>}
            </div>
          )}

         <div className="d-flex align-items-center mb-2 small">
  {renderStars()}

  <span className="ms-1 fw-semibold text-dark">
    {Number(rating).toFixed(1)}
  </span>

  {reviews > 0 && (
    <small className="ms-2 text-muted">
      ({t("ui.reviews", { count: reviews })})
    </small>
  )}
</div>
          
            {/*  Quantity Indicator */}
           {quantityAvailable !== undefined && (
           <div className="mb-2">
           {quantityAvailable === 0 ? (
           <span className="text-danger fw-bold">{t("ui.outOfStock")}</span>
            ) : quantityAvailable < 10 ? (
            <span className="text-warning fw-bold">
             {t("ui.onlyLeft", { count: quantityAvailable })}
             </span>
              ) : null}
             </div>
             )}

          <div className="product-mkt-chips">
            <button
              type="button"
              className="product-mkt-chip amazon"
              onClick={(e) => {
                e.stopPropagation();
                openMarketplaceSearch(getAmazonSearchUrl(name));
              }}
            >
              <span className="product-mkt-chip-mark" aria-hidden="true">a</span>
              Amazon
            </button>
            <button
              type="button"
              className="product-mkt-chip flipkart"
              onClick={(e) => {
                e.stopPropagation();
                openMarketplaceSearch(getFlipkartSearchUrl(name));
              }}
            >
              <span className="product-mkt-chip-mark" aria-hidden="true">ƒ</span>
              Flipkart
            </button>
          </div>

          <div className="mt-auto d-flex justify-content-between align-items-center">
            {/* <span className="fw-bold text-dark price-text">{price}</span> */}
            
      <div className="price-text">
  {hasDiscount ? (
    <>
      <span
        style={{
          textDecoration: "line-through",
          color: "#1c1616",
          fontSize: "0.85rem",
          marginRight: "6px",
        }}
      >
        ₹{mrpWithGst}
      </span>

      <span
        style={{
          fontWeight: "bold",
          color: "#e53935",
          marginRight: "6px",
        }}
      >
        ₹{salePrice}
      </span>

      {/* ✅ DISCOUNT % */}
      {discountPercent > 0 && (
        <span
          style={{
            color: "#388e3c",
            fontSize: "0.8rem",
            fontWeight: "600",
          }}
        >
          {discountPercent}% {t("ui.off")}
        </span>
      )}
    </>
  ) : (
    <span className="fw-bold text-dark">
      ₹{salePrice}
    </span>
  )}
</div>



            <div className="d-flex gap-2">
              <Button
                variant="outlined-violet"
                size="sm"
                className="px-2 py-1 rounded-circle action-btn"
                onClick={handleAddToCartClick}
                //disabled={quantityAvailable <= 0}
              >
                <FaShoppingCart />
              </Button>


              <Button
                variant="outline-secondary"
                size="sm"
                className="px-2 py-1 rounded-circle action-btn"
                onClick={handleViewDetails}
              >
                <FaEye />
              </Button>
            </div>
          </div>
        </Card.Body>
      </Card>

      {/* Offcanvas (Quick View) */}
      <Offcanvas
        show={showDrawer}
        onHide={() => setShowDrawer(false)}
        placement="end"
        backdrop={true}
        scroll={true}
        className="product-offcanvas"
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>Quick View</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <ProductQuickView
            productId={productId}
            inventoryId={id}
            onClose={() => setShowDrawer(false)}
          />
        </Offcanvas.Body>
      </Offcanvas>

      {/* Inline Responsive Styles */}
      <style>{`
        /* General Product Card Styling */
        .product-card {
          cursor: pointer;
          transition: all 0.3s ease;
          border-radius: 10px;
          overflow: hidden;
        }
        .product-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 6px 15px rgba(0, 0, 0, 0.1);
        }

        .product-img-wrapper {
          height: 220px;
          overflow: hidden;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .product-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }
        .product-card:hover .product-img {
          transform: scale(1.05);
        }

        .category-badge {
          font-size: 0.75rem;
        }
        .product-title {
          font-size: 1rem;
        }
        .price-text {
          font-size: 1rem;
        }
        .action-btn {
          border: 1px solid #ccc !important;
        }

        /* Responsive Breakpoints */
        @media (max-width: 992px) {
          .product-img-wrapper {
            height: 180px;
          }
          .product-title {
            font-size: 0.95rem;
          }
          .price-text {
            font-size: 0.95rem;
          }
        }

        @media (max-width: 768px) {
          .product-img-wrapper {
            height: 160px;
          }
          .product-title {
            font-size: 0.9rem;
          }
          .price-text {
            font-size: 0.9rem;
          }
          .action-btn {
            padding: 4px 6px !important;
            font-size: 0.85rem;
          }
        }

        @media (max-width: 576px) {
          .product-img-wrapper {
            height: 140px;
          }
          .product-title {
            font-size: 0.85rem;
          }
          .price-text {
            font-size: 0.85rem;
          }
          .category-badge {
            font-size: 0.65rem;
          }
          /* Fullscreen quick view on mobile */
          .product-offcanvas {
            width: 100% !important;
          }
        }
      `}</style>
    </>
  );
}

export default ProductCard;
