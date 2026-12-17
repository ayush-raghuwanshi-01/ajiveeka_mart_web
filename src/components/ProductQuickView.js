import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Spinner,
  Card,
  Badge,
  Tabs,
  Tab,
  Row,
  Col
} from "react-bootstrap";
import {
  FaStar,
  FaStarHalfAlt,
  FaRegStar,
  FaUsers,
  FaMapMarkerAlt,
} from "react-icons/fa";
import {
  getAmazonSearchUrl,
  getFlipkartSearchUrl,
  openMarketplaceSearch,
} from "../utils/marketplaceLinks";

const ProductQuickView = ({ productId, inventoryId, onClose }) => {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState("");

  const DEFAULT_IMG = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;

  // console.log("productId: ", productId)
  // console.log("inventoryId: ", inventoryId)

  // Fallback product (in case of error or missing API data)
  const fallbackProduct = {
    id: 0,
    name: "Sample Product",
    category: "Handicraft",
    price: "₹250",
    rating: 4.5,
    reviews: 20,
    description: "Sample product description...",
    images: [DEFAULT_IMG]
  };

  useEffect(() => {
    if (!productId) {
      setProduct(fallbackProduct);
      setSelectedImage(fallbackProduct.images[0]);
      setLoading(false);
      return;
    }

    const fetchProduct = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/mpmart/fetchSHGProductDetailsValue/${productId}`
        );

        const { unwrapApiResponse } = await import("../utils/apiResponse");
        const p = unwrapApiResponse(response.data) || response.data;

        const response2 = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/inventory/${inventoryId}`
        );
        const p2 = unwrapApiResponse(response2.data) || response2.data;
        // console.log("p2 response", p2)

        const images = [
          p2.imageUrl1,
          p2.imageUrl2,
          p2.imageUrl3,
          p2.imageUrl4,
          p2.imageUrl5,
        ]
          .filter(Boolean)
          .map(img => `${process.env.REACT_APP_API_URL}${img}`);

        // Map API fields → UI fields
        const mappedProduct = {
          id: p.id,
          name: p.productName || "N/A",
          category: p.categoryName || "Unknown Category",

          // price:  `₹${p2.salePrice?.toFixed(2) || "0.00"}`,
           salePrice: p2.salePrice || 0,
           mrpWithGst: p2.mrpWithGst || p2.salePrice || 0,
          hasDiscount: p2.discountAmount > 0,
            discountPercent: p2.discountPercent || 0,

         rating: p2.avgRating || 0,
reviews: p2.totalReviews || 0,
          shgGroupName: p2.shgGroupName || null,
          districtName: p2.districtName || null,
          wareHouseName: p2.wareHouseName || null,
          warehouseAddress: p2.warehouseAddress || null,
          warehouseCity: p2.warehouseCity || null,
          warehousePincode: p2.warehousePincode || null,
          warehouseContactPerson: p2.warehouseContactPerson || null,
          warehouseContactMobile: p2.warehouseContactMobile || null,

          description: p.metaDescription || "No description available.",
          images: images.length ? images : [DEFAULT_IMG],
        };

        setProduct(mappedProduct);
        setSelectedImage(mappedProduct.images[0]);

      } catch (error) {
        console.error("Error fetching product:", error);
        setProduct(fallbackProduct);
        setSelectedImage(fallbackProduct.images[0]);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId]);

  const renderStars = (rating = 0) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (rating >= i) stars.push(<FaStar key={i} color="#ff4081" />);
      else if (rating >= i - 0.5)
        stars.push(<FaStarHalfAlt key={i} color="#ff4081" />);
      else stars.push(<FaRegStar key={i} color="#ff4081" />);
    }
    return stars;
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!product) {
    return <div className="text-center py-5">Product not found!</div>;
  }

  return (
    <div className="p-2 p-md-3">
      <Row>
        <Col xs={12} className="text-center mb-3">
          <Card className="shadow-sm border-0">
            <Card.Img
              variant="top"
              src={selectedImage}
              onError={(e) => (e.target.src = DEFAULT_IMG)}
              className="img-fluid rounded"
              style={{ maxHeight: "280px", objectFit: "contain" }}
            />
          </Card>

          {/* Thumbnails */}
          <div className="d-flex justify-content-center mt-2 flex-wrap">
            {product.images.map((img, index) => (
              <img
                key={index}
                src={img}
                alt={`thumb-${index}`}
                onClick={() => setSelectedImage(img)}
                 onError={(e) => (e.target.src = DEFAULT_IMG)}
                className="img-thumbnail m-1"
                style={{
                  width: "60px",
                  height: "60px",
                  objectFit: "cover",
                  borderRadius: "8px",
                  cursor: "pointer",
                  border: selectedImage === img ? "2px solid #ff4081" : "1px solid #ddd"
                }}
              />
            ))}
          </div>
        </Col>

        {/* Product Info */}
        <Col xs={12}>
          <h5 className="fw-bold text-dark">{product.name}</h5>
          <h6 className="text-muted mb-2">{product.category}</h6>

          {(product.shgGroupName || product.districtName) && (
            <div className="pqv-shg-strip" aria-label="Self Help Group">
              <div className="pqv-shg-icon" aria-hidden="true">
                <FaUsers />
              </div>
              <div>
                <span className="pqv-shg-eyebrow">Self Help Group</span>
                {product.shgGroupName && (
                  <span className="pqv-shg-name">{product.shgGroupName}</span>
                )}
                {product.districtName && (
                  <span className="pqv-shg-district">
                    <FaMapMarkerAlt size={10} style={{ color: "#1a7a4a" }} />
                    {product.districtName}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="d-flex align-items-center mb-2 flex-wrap">
            {renderStars(product.rating)}
            <span className="ms-2 text-muted small">
              {product.rating} ({product.reviews} reviews)
            </span>
          </div>



        <div className="mb-2">
  {product.hasDiscount && (
    <div
      className="text-muted text-decoration-line-through"
      style={{ fontSize: "0.9rem" }}
    >
      ₹{Number(product.mrpWithGst).toFixed(2)}
    </div>
  )}

  <div className="d-flex align-items-center gap-2">
    <h5 className="fw-bold mb-0" style={{ color: "#ff4081" }}>
      ₹{Number(product.salePrice).toFixed(2)}
    </h5>

    {product.hasDiscount && product.discountPercent > 0 && (
      <span
        style={{
          fontSize: "0.85rem",
          fontWeight: "600",
          color: "#388e3c",
        }}
      >
        {product.discountPercent}% OFF
      </span>
    )}
  </div>
</div>



          <p className="text-secondary" style={{ fontSize: "0.95rem" }}>
            {product.description}
          </p>

          <div className="pqv-marketplace-row">
            <button
              type="button"
              className="pd-mkt-btn pd-mkt-amazon"
              onClick={() =>
                openMarketplaceSearch(getAmazonSearchUrl(product.name))
              }
            >
              <span className="pd-mkt-mark" aria-hidden="true">a</span>
              <span className="pd-mkt-copy">
                <span className="pd-mkt-title">Amazon</span>
                <span className="pd-mkt-sub">Buy on Amazon</span>
              </span>
              <span className="pd-mkt-arrow" aria-hidden="true">↗</span>
            </button>
            <button
              type="button"
              className="pd-mkt-btn pd-mkt-flipkart"
              onClick={() =>
                openMarketplaceSearch(getFlipkartSearchUrl(product.name))
              }
            >
              <span className="pd-mkt-mark" aria-hidden="true">ƒ</span>
              <span className="pd-mkt-copy">
                <span className="pd-mkt-title">Flipkart</span>
                <span className="pd-mkt-sub">Buy on Flipkart</span>
              </span>
              <span className="pd-mkt-arrow" aria-hidden="true">↗</span>
            </button>
          </div>

          {(product.warehouseAddress || product.warehouseContactMobile) && (
            <div className="pd-warehouse-block pqv-warehouse-block">
              <p className="pd-marketplace-label">Visit warehouse to buy</p>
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

          <div className="mt-3">
            <Badge bg="light" text="dark" className="me-2 mb-2">
              Free Shipping
            </Badge>
            <Badge bg="light" text="dark" className="mb-2">
              Cash on Delivery
            </Badge>
          </div>

          {/* Tabs */}
          <div className="mt-4">
            <Tabs defaultActiveKey="description" id="quickview-tabs" className="mb-2">
              <Tab eventKey="description" title="Description">
                <p className="small">{product.description}</p>
              </Tab>

              <Tab eventKey="shipping" title="Shipping Info">
                <p className="small mb-0">
                  Delivery within <strong>5–7 business days</strong>. Free shipping on orders above ₹1000.
                </p>
              </Tab>
            </Tabs>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default ProductQuickView;
