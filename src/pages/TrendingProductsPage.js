import React, { useEffect, useState } from "react";
import { Container, Row, Col, Spinner, Pagination } from "react-bootstrap";
import ProductCard from "../components/ProductCard";
import axios from "axios";
import { useTranslation } from "react-i18next";

function TrendingProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(0);      // backend page (0-based)
  const [size] = useState(12);              // items per page
  const [totalPages, setTotalPages] = useState(0);

  const { i18n } = useTranslation();
  const lang = i18n.language;

  const API_URL = process.env.REACT_APP_API_URL;
  const IMAGE_BASE_URL =
    process.env.REACT_APP_IMAGE_BASE_URL || "/assets";

  const fetchTrendingProducts = async (pageNo) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/inventory`, {
        params: {
          page: pageNo,
          size: size,
          forStorefront: true,
        },
      });

      const { unwrapApiResponse, unwrapPageContent } = await import("../utils/apiResponse");
      const page = unwrapApiResponse(response.data) || response.data;
      const apiProducts = unwrapPageContent(response.data);

      // Use server page as-is so totalPages stays consistent (no post-filter short pages)
      setProducts(apiProducts);
      setTotalPages(page?.totalPages || response.data?.totalPages || 0);
    } catch (error) {
      console.error("Error loading products:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrendingProducts(page);
  }, [page]);

  const getName = (prod) => {
    if (lang === "hi" && prod.productNameHindi) {
      return prod.productNameHindi;
    }
    return prod.productName;
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 0 && newPage < totalPages) {
      setPage(newPage);
    }
  };

  return (
    <section className="py-5">
      <Container>
        <h3 className="fw-bold mb-4">Explore More Products</h3>

        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : (
          <>
            <Row className="g-4">
              {products.map((prod) => (
                <Col key={prod.inventoryId} xs={12} sm={6} md={3}>
                  <ProductCard
                    id={prod.inventoryId}
                    productId={prod.productMasterId}
                    name={getName(prod)}
                    category={prod.categoryName}
                    salePrice={prod.salePrice}
                    mrpWithGst={prod.mrpWithGst}
                    hasDiscount={prod.hasDiscount}
                    discountPercent={prod.discountPercent}
                    quantityAvailable={prod.quantityAvailable}
                    cgst={prod.cgst}
                    sgst={prod.sgst}
                    igst={prod.igst}
                    gstCgstAmount={prod.gstCgstAmount}
                    gstSgstAmount={prod.gstSgstAmount}
                    gstIgstAmount={prod.gstIgstAmount}
                    gstTotalAmount={prod.gstTotalAmount}
                    image={
                      prod.imagePath
                        ? `${API_URL}${prod.imagePath}`
                        : `${IMAGE_BASE_URL}/images/no-image-available.png`
                    }
                    rating={prod.avgRating ?? 0}
                    reviews={prod.totalReviews ?? 0}
                  />
                </Col>
              ))}
            </Row>

            {/* 🔹 Pagination */}
            {totalPages > 1 && (
              <div className="d-flex justify-content-center mt-5">
                <Pagination>
                  <Pagination.Prev
                    disabled={page === 0}
                    onClick={() => handlePageChange(page - 1)}
                  />

                  {[...Array(totalPages)].map((_, index) => (
                    <Pagination.Item
                      key={index}
                      active={index === page}
                      onClick={() => handlePageChange(index)}
                    >
                      {index + 1}
                    </Pagination.Item>
                  ))}

                  <Pagination.Next
                    disabled={page === totalPages - 1}
                    onClick={() => handlePageChange(page + 1)}
                  />
                </Pagination>
              </div>
            )}
          </>
        )}
      </Container>
    </section>
  );
}

export default TrendingProductsPage;
