import React, { useEffect, useState } from "react";
import { Container, Row, Col, Button, Spinner } from "react-bootstrap";
import ProductCard from "./ProductCard";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";


function TrendingProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  // 🔹 Image Base URL
  const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "/assets";
  // const API_URL2 = process.env.REACT_APP_API_URL;

  const API_URL = `${process.env.REACT_APP_API_URL}`;
  const navigate = useNavigate();

  const handleViewAll = () => {
    navigate("/trendingproductpage");
  };

  const fetchTrendingProducts = async () => {

    try {
      const response = await axios.get(API_URL + `/api/inventory`, {
        params: { page: 0, size: 8, forStorefront: true },
      });

      console.log("response: ", response.data.content)

      //const apiProducts = response.data?.content || [];

      const apiProducts = response.data?.content || [];

      // const enabledProducts = apiProducts.filter(
      //   (item) => item.isEnabled === "Active"
      // );

      setProducts(apiProducts);

    } catch (error) {
      console.error("Error loading trending products:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrendingProducts();
  }, []);

  const handleAddToCart = (name) => {
    alert(`Added ${name} to cart`);
  };

  const getName = (prod) => {
    if (lang === "hi" && prod.productNameHindi) {
      return prod.productNameHindi;
    }
    return prod.productName;
  };


  return (
    <section className="py-5">
      <Container>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h3 className="fw-bold m-0" style={{ fontSize: "1.5rem" }}>{t("common.trendingProducts")}</h3>
          <Button variant="btn btn-outline-primary px-4 rounded-pill fw-semibold" onClick={handleViewAll}>
            {t("common.viewAll")}
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : (
          <Row className="g-4">
            {products.map((prod) => (
              <Col key={prod.inventoryId} xs={12} sm={6} md={3}>
                <ProductCard
                  id={prod.inventoryId}  //this is product.inventoryId
                  productId={prod.productMasterId}
                  name={getName(prod)}
                  category={prod.categoryName}
                  // price={`₹${prod.sellingPrice}`}
                  salePrice={prod.salePrice}
                  mrpWithGst={prod.mrpWithGst}
                  hasDiscount={prod.hasDiscount}
                  discountPercent={prod.discountPercent}

                  quantityAvailable={prod.quantityAvailable}  //quantity_avaialable
                  cgst={prod.cgst}
                  sgst={prod.sgst}
                  igst={prod.igst}
                  gstCgstAmount={prod.gstCgstAmount}
                  gstSgstAmount={prod.gstSgstAmount}
                  gstIgstAmount={prod.gstIgstAmount}
                  gstTotalAmount={prod.gstTotalAmount}
                  // image={
                  //   prod.imagePath
                  //     ? `${API_URL}${prod.imagePath}`
                  //     : `${IMAGE_BASE_URL}/images/no-image-available.png`
                  // }
                  image={
                    `${API_URL}${prod.imagePath}`

                  }
                  rating={prod.avgRating ?? 0}
                  reviews={prod.totalReviews ?? 0}

                  onAddToCart={() => handleAddToCart(prod.productName)}
                />
              </Col>

            ))}
          </Row>
        )}
      </Container>
    </section>
  );
}

export default TrendingProducts;
