import React, { useEffect, useState } from "react";
import { Container, Row, Col, Button, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ProductCard from "../../components/ProductCard";
import { fetchWishlistItems } from "../../services/wishlistService";
import { useWishlist } from "../../context/WishlistContext";

const API_URL = `${process.env.REACT_APP_API_URL}`;

// Login-required page (route is Protected). Items come from GET /api/wishlist;
// removing the heart on a card drops it here too (ids in context change -> refetch).
function WishlistPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { wishlistIds } = useWishlist();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchWishlistItems();
        if (!cancelled) setItems(data || []);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wishlistIds]);

  return (
    <Container className="py-5">
      <h3 className="fw-bold mb-4">{t("ui.myWishlist")}</h3>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-5">
          <p className="fs-5 text-muted mb-3">{t("ui.wishlistEmpty")}</p>
          <Button variant="danger" onClick={() => navigate("/")}>
            {t("ui.continueShopping")}
          </Button>
        </div>
      ) : (
        <Row className="g-4">
          {items.map((item) => (
            <Col key={item.inventoryId} xs={12} sm={6} md={3}>
              <ProductCard
                id={item.inventoryId}
                productId={item.productMasterId}
                name={item.productName}
                salePrice={item.sellingPrice}
                mrpWithGst={item.mrp}
                hasDiscount={Number(item.mrp) > Number(item.sellingPrice)}
                discountPercent={item.discountPercent}
                quantityAvailable={item.quantityAvailable ?? 0}
                image={item.imageUrl1 ? `${API_URL}${item.imageUrl1}` : undefined}
                shgGroupName={item.shgGroupName}
                districtName={item.districtName}
              />
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
}

export default WishlistPage;
