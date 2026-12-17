import { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Badge,
  Breadcrumb,
  Image,
} from "react-bootstrap";
import {
  FaStar,
  FaStarHalfAlt,
  FaRegStar,
  FaShoppingCart,
  FaShieldAlt,
  FaUndo,
  FaHeadset,
  FaTruck,
  FaCheckCircle,
  FaHeart,
  FaChevronLeft,
  FaChevronRight,
  FaTshirt,
  FaRuler,
  FaLeaf,
  FaThList,
  FaStar as FaStarSolid,
  FaRegStar as FaRegStarOutline,
  FaListUl,
  FaUsers,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { MdVerified, MdLocalShipping } from "react-icons/md";
import {
  getAmazonSearchUrl,
  getFlipkartSearchUrl,
  openMarketplaceSearch,
} from "../utils/marketplaceLinks";
import { toast } from "react-toastify";
import axios from "axios";

import { useDispatch } from "react-redux";
import { useParams, useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";

import { addToCart, clearCart } from "../store/cartSlice";
import { useWishlist } from "../context/WishlistContext";

import { useTranslation } from "react-i18next";

import { getProductByPmsId, getProductMasterById } from "../services/shgProductService";
import api from "../services/api";

const IMAGE_BASE_URL = process.env.REACT_APP_API_BASE_URL || "";
const DEFAULT_IMG = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;
const STATIC_REVIEWS = [
  {
    id: 1,
    userName: "Ramesh Kumar",
    rating: 5,
    review: "Excellent quality! Authentic handmade product. Totally worth the price.",
    images: [`/images/banner-img-1.png`, `/images/banner-img-1.png`],
    createdAt: "2024-12-10",
  },
  {
    id: 2,
    userName: "Sunita Verma",
    rating: 4,
    review: "Very nice craftsmanship. Packaging was good and delivery was fast.",
    images: [],
    createdAt: "2024-11-25",
  },
  {
    id: 3,
    userName: "Amit Patel",
    rating: 4.5,
    review: "Looks exactly like the photos. Supporting SHG artisans feels great!",
    images: [`/images/banner-img-1.png`],
    createdAt: "2024-10-18",
  },
];

function ProductDetails() {
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("description");
  const { isWishlisted, toggleWishlist } = useWishlist();
  const dispatch = useDispatch();
  const [reviews, setReviews] = useState(STATIC_REVIEWS);
  const [avgRating, setAvgRating] = useState(0);
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();

  useEffect(() => {
    if (product?.inventoryId) {
      fetchReviews();
    }
  }, [product?.inventoryId]);

  const fetchReviews = async () => {
    try {
      // Storefront reviews are inventory-based, not productMaster aggregate
      const res = await axios.get(
        `${API_BASE_URL}/feedback/inventory/review/${product.inventoryId}`
      );
      const { unwrapApiResponse } = await import("../utils/apiResponse");
      const reviewPayload = unwrapApiResponse(res.data) || res.data || {};
      const { avgRating, totalReviews, reviews } = reviewPayload;
      const normalizedReviews = (reviews || []).map((r) => ({
        id: r.id,
        userName: r.userName || t("ui.verifiedBuyer"),
        rating: r.rating || 0,
        review: r.description || "",
        images: r.images1 || [],
        createdAt: r.createdAt,
      }));
      setReviews(normalizedReviews);
      setAvgRating(avgRating?.toFixed(1) || "0.0");
    } catch (err) {
      console.error("Review API failed", err);
      setReviews([]);
      setAvgRating("0.0");
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [productId]);

  const IMAGE_BASE_URL = process.env.REACT_APP_API_BASE_URL || "";
  const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "";

  const fetchProductDetails = async () => {
    try {
      const res1 = await getProductByPmsId(productId);
      const inventory = Array.isArray(res1.data?.content)
        ? res1.data.content[0]
        : res1.data;

      const images = [
        inventory.imageUrl1,
        inventory.imageUrl2,
        inventory.imageUrl3,
        inventory.imageUrl4,
        inventory.imageUrl5,
      ]
        .filter(Boolean)
        .map((img) => IMAGE_BASE_URL + img);

      setSelectedImage(images[0] || "");
      setSelectedImageIndex(0);

      const res2 = await getProductMasterById(inventory.productMasterId);
      const master = res2.data;

      setProduct({
        inventoryId: inventory.id,
        productMasterId: inventory.productMasterId,
        product_name: master.productName,
        product_name_hindi: master.hindiName,
        category_name: master.categoryName,
        salePrice: inventory.salePrice,
        mrpWithGst: inventory.mrpWithGst,
        hasDiscount: inventory.hasDiscount,
        discountAmount: inventory.discountAmount,
        discountPercent: inventory.discountPercent,
        quantityAvailable: inventory.quantityAvailable,
        images,
        description: master.metaDescription,
        specifications: master.specifications || null,
        rating: inventory.avgRating || 0,
        totalReviews: inventory.totalReviews || 0,
        shgGroupName: inventory.shgGroupName || null,
        districtName: inventory.districtName || null,
        wareHouseName: inventory.wareHouseName || null,
        warehouseAddress: inventory.warehouseAddress || null,
        warehouseCity: inventory.warehouseCity || null,
        warehousePincode: inventory.warehousePincode || null,
        warehouseContactPerson: inventory.warehouseContactPerson || null,
        warehouseContactMobile: inventory.warehouseContactMobile || null,
      });
    } catch (err) {
      console.error("Product fetch failed", err);
    }
  };

  const renderStars = (rating = 0) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (rating >= i) stars.push(<FaStar key={i} color="#ff9800" />);
      else if (rating >= i - 0.5)
        stars.push(<FaStarHalfAlt key={i} color="#ff9800" />);
      else stars.push(<FaRegStar key={i} color="#ff9800" />);
    }
    return stars;
  };

  const handlePrevImage = () => {
    if (!product?.images?.length) return;
    const newIdx =
      (selectedImageIndex - 1 + product.images.length) % product.images.length;
    setSelectedImageIndex(newIdx);
    setSelectedImage(product.images[newIdx]);
  };

  const handleNextImage = () => {
    if (!product?.images?.length) return;
    const newIdx = (selectedImageIndex + 1) % product.images.length;
    setSelectedImageIndex(newIdx);
    setSelectedImage(product.images[newIdx]);
  };

  const handleThumbnailClick = (img, idx) => {
    setSelectedImage(img);
    setSelectedImageIndex(idx);
  };

  if (!product) {
    return (
      <div className="pd-loading-screen">
        <div className="spinner-border" style={{ color: "#e91e63" }}></div>
        <p className="mt-3 text-muted">Loading product details...</p>
      </div>
    );
  }

  const handleAddToCartClick = (e) => {
    e.stopPropagation();
    addToCartHandler();
  };

  const handleBuyNowClick = (e) => {
    e.stopPropagation();
    const buyNowItem = {
      id: product.inventoryId,
      name:
        lang === "hi" && product.product_name_hindi
          ? product.product_name_hindi
          : product.product_name,
      price: product.salePrice,
      image: product.images?.[0] || "",
      quantity: 1,
      cartId: null,
      cgst: 0,
      sgst: 0,
      igst: 0,
      gstCgstAmount: 0,
      gstSgstAmount: 0,
      gstIgstAmount: 0,
      gstTotalAmount: 0,
      availableQty: product.quantityAvailable,
    };
    navigate("/cart?buyNow=true", { state: { buyNowItem } });
  };

  const addToCartHandler = async (redirectTo = null) => {
    if (!product) return;
    const cartItem = {
      inventoryId: product.inventoryId,
      productName:
        lang === "hi" && product.product_name_hindi
          ? product.product_name_hindi
          : product.product_name,
      category: product.category_name,
      unitPrice: product.salePrice,
      imageUrl: product.images?.[0] || "",
      quantity: 1,
    };
    const isLoggedIn = !!localStorage.getItem("user");

    if (!isLoggedIn) {
      dispatch(addToCart(cartItem));
      if (redirectTo === "payment") {
        dispatch(clearCart());
        dispatch(addToCart(cartItem));
        navigate("/cart?buyNow=true");
        return;
      } else {
        Swal.fire({
          icon: "success",
          title: "Added to Cart",
          text: "Product added successfully!",
          confirmButtonColor: "#e91e63",
        }).then(() => navigate(-1));
      }
      return;
    }

    try {
      const res = await api.post(`${API_BASE_URL}/mpmart/addToCart`, {
        inventoryId: product.inventoryId,
        quantity: 1,
      });
      const { status, message, data } = res.data;
      if (status) {
        dispatch(addToCart(data));
        if (redirectTo === "payment") {
          dispatch(clearCart());
          dispatch(addToCart(cartItem));
          navigate("/cart?buyNow=true");
          return;
        } else {
          Swal.fire({
            icon: "success",
            title: "Added to Cart",
            text: message,
            confirmButtonColor: "#e91e63",
          }).then(() => navigate(-1));
        }
      } else {
        toast.error(message || "Unable to add item.");
      }
    } catch (err) {
      dispatch(addToCart(cartItem));
      if (redirectTo === "payment") {
        dispatch(clearCart());
        dispatch(addToCart(cartItem));
        navigate("/cart?buyNow=true");
        return;
      } else {
        toast.info("🛒 Added to cart (Offline)");
      }
    }
  };

  const productName =
    lang === "hi" && product.product_name_hindi
      ? product.product_name_hindi
      : product.product_name;

  const MAX_THUMBS_VISIBLE = 4;
  const extraCount = product.images.length - MAX_THUMBS_VISIBLE;

  const tabs = [
    { key: "description", label: t("common.description") || "Description", icon: <FaListUl /> },
    { key: "specs", label: t("common.specifications") || "Specifications", icon: <FaThList /> },
    { key: "reviews", label: `${t("common.review") || "Reviews"} (${product.totalReviews || reviews.length})`, icon: <FaStarSolid /> },
    { key: "shipping", label: t("ui.shippingReturns"), icon: <FaTruck /> },
  ];

  return (
    <div className="pd-page">
      {/* ── Breadcrumb ── */}
      <div className="pd-breadcrumb-bar">
        <Container>
          <nav className="pd-breadcrumb">
            <Link to="/" className="pd-bc-link">{t("common.home") || "Home"}</Link>
            <span className="pd-bc-sep">›</span>
            <Link to="/products" className="pd-bc-link">{product.category_name}</Link>
            <span className="pd-bc-sep">›</span>
            <span className="pd-bc-active">{productName}</span>
          </nav>
        </Container>
      </div>

      {/* ── Main Product Section ── */}
      <Container className="pd-container">

        {/* ── Unified product card ── */}
        <div className="pd-unified-card">
          <div className="pd-unified-inner">

            {/* ── Left: Image Gallery ── */}
            <div className="pd-gallery pd-unified-gallery">
              {/* Main image */}
              <div className="pd-main-img-wrap">
                {product.hasDiscount && product.discountPercent > 0 && (
                  <span className="pd-discount-badge">{product.discountPercent}% OFF</span>
                )}
                <button
                  className="pd-wishlist-btn"
                  onClick={() => toggleWishlist(product.inventoryId)}
                  aria-label={t("ui.wishlist")}
                >
                  <FaHeart color={isWishlisted(product.inventoryId) ? "#e91e63" : "#ccc"} size={18} />
                </button>

                {product.images.length > 1 && (
                  <>
                    <button className="pd-nav-btn pd-nav-prev" onClick={handlePrevImage} aria-label="Previous">
                      <FaChevronLeft size={14} />
                    </button>
                    <button className="pd-nav-btn pd-nav-next" onClick={handleNextImage} aria-label="Next">
                      <FaChevronRight size={14} />
                    </button>
                  </>
                )}

                <img
                  src={selectedImage || DEFAULT_IMG}
                  alt={productName}
                  className="pd-main-img"
                  onError={(e) => { e.target.onerror = null; e.target.src = DEFAULT_IMG; }}
                />
              </div>

              {/* Thumbnails */}
              {product.images.length >= 1 && (
                <div className="pd-thumbs-row">
                  {product.images.slice(0, MAX_THUMBS_VISIBLE).map((img, i) => (
                    <button
                      key={i}
                      className={`pd-thumb-btn${selectedImageIndex === i ? " pd-thumb-active" : ""}`}
                      onClick={() => handleThumbnailClick(img, i)}
                    >
                      <img
                        src={img}
                        alt={`view-${i}`}
                        className="pd-thumb-img"
                        onError={(e) => { e.target.onerror = null; e.target.src = DEFAULT_IMG; }}
                      />
                    </button>
                  ))}
                  {extraCount > 0 && (
                    <button
                      className="pd-thumb-btn pd-thumb-more"
                      onClick={() => handleThumbnailClick(product.images[MAX_THUMBS_VISIBLE], MAX_THUMBS_VISIBLE)}
                    >
                      +{extraCount}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ── Divider ── */}
            <div className="pd-unified-divider" />

            {/* ── Right: Product Info ── */}
            <div className="pd-info pd-unified-info">

              {/* Name */}
              <h1 className="pd-product-name">{productName}</h1>

              {/* Rating row */}
              <div className="pd-rating-row">
                <div className="pd-stars">{renderStars(product.rating || 0)}</div>
                <span className="pd-rating-val">{(product.rating || 0).toFixed(1)}</span>
                <span className="pd-rating-count">({t("ui.reviews", { count: product.totalReviews || 0 })})</span>
                <span className="pd-rating-divider">|</span>
                <span className="pd-sku-text">SKU: {product.inventoryId}</span>
              </div>

              {/* Category badge */}
              <div className="pd-category-row">
                <span className="pd-category-badge">{product.category_name}</span>
              </div>

              {/* SHG origin strip (hide if both empty; never show mobile) */}
              {(product.shgGroupName || product.districtName) && (
                <div className="pd-shg-strip" aria-label="Self Help Group">
                  <div className="pd-shg-strip-icon" aria-hidden="true">
                    <FaUsers />
                  </div>
                  <div className="pd-shg-strip-body">
                    <span className="pd-shg-strip-eyebrow">Self Help Group</span>
                    {product.shgGroupName && (
                      <span className="pd-shg-strip-name">{product.shgGroupName}</span>
                    )}
                    {product.districtName && (
                      <span className="pd-shg-strip-district">
                        <FaMapMarkerAlt className="pd-shg-pin" />
                        {product.districtName}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Price block */}
              <div className="pd-price-block">
                {product.hasDiscount ? (
                  <>
                    <span className="pd-sale-price">₹{product.salePrice}</span>
                    <span className="pd-mrp-price">₹{product.mrpWithGst}</span>
                    {product.discountPercent > 0 && (
                      <span className="pd-off-badge">{product.discountPercent}% OFF</span>
                    )}
                  </>
                ) : (
                  <span className="pd-sale-price">₹{product.salePrice}</span>
                )}
              </div>
              <p className="pd-tax-note">Inclusive of all taxes</p>

              {/* Description snippet */}
              {product.description && (
                <p className="pd-description-snippet">{product.description}</p>
              )}

              {/* Highlights */}
              <div className="pd-highlights">
                <p className="pd-section-label">Highlights</p>
                <div className="pd-highlights-row">
                  <div className="pd-highlight-item">
                    <FaLeaf className="pd-hl-icon" />
                    <span>Premium Quality Fabric</span>
                  </div>
                  <div className="pd-highlight-item">
                    <FaRuler className="pd-hl-icon" />
                    <span>Perfect Fit</span>
                  </div>
                  <div className="pd-highlight-item">
                    <FaUndo className="pd-hl-icon" />
                    <span>Easy Returns</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pd-action-row">
                <button className="pd-add-to-cart-btn" onClick={handleAddToCartClick}>
                  <FaShoppingCart className="me-2" />
                  {t("common.addToCart") || "Add to Cart"}
                </button>
                <button className="pd-buy-now-btn" onClick={handleBuyNowClick}>
                  {t("common.buyNow") || "Buy Now"}
                </button>
              </div>

              <div className="pd-marketplace-block">
                <p className="pd-marketplace-label">
                  {t("common.findOnMarketplace") || "Also find this product on"}
                </p>
                <div className="pd-marketplace-row">
                  <button
                    type="button"
                    className="pd-mkt-btn pd-mkt-amazon"
                    onClick={() =>
                      openMarketplaceSearch(getAmazonSearchUrl(productName))
                    }
                  >
                    <span className="pd-mkt-mark" aria-hidden="true">a</span>
                    <span className="pd-mkt-copy">
                      <span className="pd-mkt-title">Amazon</span>
                      <span className="pd-mkt-sub">
                        {t("common.buyOnAmazon") || "Buy on Amazon"}
                      </span>
                    </span>
                    <span className="pd-mkt-arrow" aria-hidden="true">↗</span>
                  </button>
                  <button
                    type="button"
                    className="pd-mkt-btn pd-mkt-flipkart"
                    onClick={() =>
                      openMarketplaceSearch(getFlipkartSearchUrl(productName))
                    }
                  >
                    <span className="pd-mkt-mark" aria-hidden="true">ƒ</span>
                    <span className="pd-mkt-copy">
                      <span className="pd-mkt-title">Flipkart</span>
                      <span className="pd-mkt-sub">
                        {t("common.buyOnFlipkart") || "Buy on Flipkart"}
                      </span>
                    </span>
                    <span className="pd-mkt-arrow" aria-hidden="true">↗</span>
                  </button>
                </div>
              </div>

              {(product.warehouseAddress || product.warehouseContactMobile) && (
                <div className="pd-warehouse-block">
                  <p className="pd-marketplace-label">
                    {t("common.visitWarehouse") || "Visit warehouse to buy"}
                  </p>
                  {product.wareHouseName && (
                    <div className="pd-wh-name">{product.wareHouseName}</div>
                  )}
                  {(product.warehouseAddress ||
                    product.warehouseCity ||
                    product.warehousePincode) && (
                    <div className="pd-wh-address">
                      {[
                        product.warehouseAddress,
                        product.warehouseCity,
                        product.warehousePincode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  )}
                  {(product.warehouseContactPerson ||
                    product.warehouseContactMobile) && (
                    <div className="pd-wh-contact">
                      {product.warehouseContactPerson && (
                        <span className="pd-wh-officer">
                          {product.warehouseContactPerson}
                        </span>
                      )}
                      {product.warehouseContactMobile && (
                        <a
                          className="pd-wh-phone"
                          href={`tel:${product.warehouseContactMobile}`}
                        >
                          {product.warehouseContactMobile}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Availability */}
              <div className="pd-availability">
                <span className="pd-avail-label">Availability:</span>{" "}
                {product.quantityAvailable > 0 ? (
                  <span className="pd-in-stock">
                    <FaCheckCircle size={13} className="me-1" />
                    {t("common.inStock") || "In stock"}
                  </span>
                ) : (
                  <span className="pd-out-stock">{t("common.outOfStock") || "Out of Stock"}</span>
                )}
              </div>

              {/* Trust badges */}
              <div className="pd-trust-row">
                <div className="pd-trust-item">
                  <FaShieldAlt className="pd-trust-icon" />
                  <span>Secure Payments</span>
                </div>
                <div className="pd-trust-item">
                  <FaUndo className="pd-trust-icon" />
                  <span>Easy Returns</span>
                </div>
                <div className="pd-trust-item">
                  <FaHeadset className="pd-trust-icon" />
                  <span>24x7 Support</span>
                </div>
                <div className="pd-trust-item">
                  <MdLocalShipping className="pd-trust-icon" />
                  <span>Shipping &amp; Returns</span>
                </div>
              </div>{/* end pd-trust-row */}

            </div>{/* end pd-unified-info */}
          </div>{/* end pd-unified-inner */}
        </div>{/* end pd-unified-card */}

        {/* ── Tabs Section ── */}
        <div className="pd-tabs-section">
          {/* Tab headers */}
          <div className="pd-tab-header">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                className={`pd-tab-btn${activeTab === tab.key ? " pd-tab-active" : ""}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <span className="pd-tab-icon">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="pd-tab-content">

            {/* Description Tab */}
            {activeTab === "description" && (
              <div className="pd-tab-pane">
                {product.description ? (
                  <>
                    <p className="pd-desc-text">{product.description}</p>
                    {product.specifications && (
                      <div className="pd-desc-specs-grid">
                        {Object.entries(product.specifications).map(([key, value]) => (
                          <div key={key} className="pd-desc-spec-item">
                            <FaCheckCircle className="pd-desc-check" />
                            <span><strong>{key.charAt(0).toUpperCase() + key.slice(1)}:</strong> {value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-muted">No description available.</p>
                )}
              </div>
            )}

            {/* Specifications Tab */}
            {activeTab === "specs" && (
              <div className="pd-tab-pane">
                {product.specifications ? (
                  <div className="pd-specs-table-wrap">
                    <table className="pd-specs-table">
                      <tbody>
                        {Object.entries(product.specifications).map(([key, value], idx) => (
                          <tr key={key} className={idx % 2 === 0 ? "pd-specs-row-even" : ""}>
                            <td className="pd-specs-key">{key.charAt(0).toUpperCase() + key.slice(1)}</td>
                            <td className="pd-specs-val">{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted">No specifications available.</p>
                )}
              </div>
            )}

            {/* Reviews Tab */}
            {activeTab === "reviews" && (
              <div className="pd-tab-pane">
                {/* Summary */}
                <div className="pd-review-summary">
                  <div className="pd-review-score">
                    <span className="pd-review-big-num">{avgRating || (product.rating || 0).toFixed(1)}</span>
                    <div className="pd-review-stars-wrap">
                      {renderStars(parseFloat(avgRating) || product.rating || 0)}
                    </div>
                    <span className="pd-review-count-text">{t("ui.reviews", { count: product.totalReviews || reviews.length })}</span>
                  </div>
                </div>

                <hr className="pd-review-divider" />

                {/* Reviews list */}
                {reviews.length === 0 ? (
                  <p className="text-muted text-center py-3">
                    No reviews yet. Be the first to review this product!
                  </p>
                ) : (
                  reviews.map((review, index) => (
                    <div key={index} className="pd-review-card">
                      <div className="pd-review-top">
                        <div className="pd-reviewer-avatar">
                          {(review.userName || "V")[0].toUpperCase()}
                        </div>
                        <div className="pd-reviewer-info">
                          <strong className="pd-reviewer-name">{review.userName || t("ui.verifiedBuyer")}</strong>
                          <div className="pd-review-stars">{renderStars(review.rating)}</div>
                        </div>
                        <span className="pd-review-date ms-auto">
                          {new Date(review.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="pd-review-text">{review.review}</p>
                      {review.images?.length > 0 && (
                        <div className="pd-review-imgs">
                          {review.images.map((img, i) => (
                            <img
                              key={i}
                              src={`${IMAGE_BASE_URL}${img}`}
                              alt={`review-${i}`}
                              className="pd-review-img"
                              onError={(e) => (e.target.src = DEFAULT_IMG)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Shipping & Returns Tab */}
            {activeTab === "shipping" && (
              <div className="pd-tab-pane">
                <div className="pd-shipping-grid">
                  <div className="pd-shipping-card">
                    <FaTruck className="pd-shipping-icon" />
                    <h6 className="pd-shipping-title">Free Shipping</h6>
                    <p className="pd-shipping-desc">Free shipping on orders above ₹499. Delivered in 5-7 business days.</p>
                  </div>
                  <div className="pd-shipping-card">
                    <FaUndo className="pd-shipping-icon" />
                    <h6 className="pd-shipping-title">Easy Returns</h6>
                    <p className="pd-shipping-desc">7-day hassle-free returns. No questions asked return policy.</p>
                  </div>
                  <div className="pd-shipping-card">
                    <FaShieldAlt className="pd-shipping-icon" />
                    <h6 className="pd-shipping-title">Secure Payments</h6>
                    <p className="pd-shipping-desc">100% secure payment. Your data is always protected.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}

export default ProductDetails;
