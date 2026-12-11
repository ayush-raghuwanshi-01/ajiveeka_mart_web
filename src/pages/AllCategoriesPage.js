import React, { useEffect, useState } from "react";
import { Container, Card } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getCategories } from "../services/categoryService";

// Image base URL
const IMAGE_URL = process.env.REACT_APP_API_URL || "/assets";

// Pastel colors from your original static design
const cardColors = [
  "#fff8f5",
  "#f8f5ff",
  "#f5fff8",
  "#f5fdf0",
  "#fff5f5",
  "#fff8f0",
  "#fdfff5",
  "#f5f8ff",
  "#f5fffc",
];

function AllCategoriesPage() {
  const { t } = useTranslation();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch categories dynamically from backend
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await getCategories();

        console.log("Categories received:", data);

        setCategories(data);
      } catch (error) {
        console.error("Failed to load Categories:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCategories();
  }, []);

  // Loading state
  if (loading) {
    return (
      <section className="py-5 all-categories-page">
        <Container>
          <div
            className="d-flex justify-content-center align-items-center"
            style={{ minHeight: "50vh" }}
          >
            <div className="spinner-border text-danger" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="py-5 all-categories-page">
      <Container>
        {/* Page Header */}
        <div className="mb-4">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link
                  to="/"
                  className="text-decoration-none"
                  style={{ color: "#e91e63" }}
                >
                  Home
                </Link>
              </li>

              <li className="breadcrumb-item active" aria-current="page">
                All Categories
              </li>
            </ol>
          </nav>

          <h2
            className="fw-bold"
            style={{
              color: "#1a1a1a",
              fontSize: "2rem",
            }}
          >
            {t("common.shopByCategories") || "Shop by Categories"}
          </h2>

          <p className="text-muted mt-1">
            Explore our wide range of authentic, handcrafted products from local
            artisans.
          </p>
        </div>

        {/* Divider */}
        <hr className="mb-4" style={{ borderColor: "#f0e0e0" }} />

        {/* Dynamic Categories Grid */}
        <div className="row g-4">
          {categories.map((cat, idx) => {
            // Dynamic image URL from backend
            const imageUrl = cat.defaultImage
              ? `${IMAGE_URL.replace(/\/$/, "")}/${cat.defaultImage.replace(/^\//, "").split("/").map(encodeURIComponent).join("/")}`
              : "";

            // Assign pastel background dynamically
            const cardBgColor = cardColors[idx % cardColors.length];

            return (
              <div
                key={cat.categoryName || idx}
                className="col-12 col-sm-6 col-md-4 col-lg-3"
              >
                <Link
                  to={`/productlist/${cat.categoryName}`}
                  className="text-decoration-none"
                >
                  <Card
                    className="h-100 border-0 all-cat-card"
                    style={{
                      backgroundColor: cardBgColor,
                      borderRadius: "16px",
                      overflow: "hidden",
                      transition: "all 0.3s ease",
                      border: "1px solid #f2ece9",
                    }}
                  >
                    {/* Image Area */}
                    <div
                      className="d-flex justify-content-center align-items-center pt-4 pb-2"
                      style={{ minHeight: "140px" }}
                    >
                      {imageUrl && (
                        <img
                          src={imageUrl}
                          alt={cat.categoryName}
                          className="all-cat-img"
                          onError={(e) => {
                            console.error(
                              "Failed to load category image:",
                              imageUrl,
                            );
                            e.currentTarget.style.display = "none";
                          }}
                          style={{
                            maxHeight: "120px",
                            maxWidth: "120px",
                            objectFit: "contain",
                            filter:
                              "drop-shadow(0px 6px 12px rgba(0,0,0,0.12))",
                            transition: "transform 0.3s ease",
                          }}
                        />
                      )}
                    </div>

                    {/* Text Area */}
                    <Card.Body className="text-center pb-4">
                      <h5
                        className="fw-bold text-dark mb-1"
                        style={{ fontSize: "1.05rem" }}
                      >
                        {cat.categoryName}
                      </h5>

                      <p
                        className="text-muted mb-0"
                        style={{
                          fontSize: "0.82rem",
                          lineHeight: "1.4",
                        }}
                      >
                        {cat.description ||
                          cat.categoryNameHindi ||
                          "Explore Products"}
                      </p>
                    </Card.Body>

                    {/* Hover Overlay Arrow */}
                    <div className="all-cat-arrow">
                      <span
                        style={{
                          color: "#e91e63",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                        }}
                      >
                        Explore →
                      </span>
                    </div>
                  </Card>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Empty State */}
        {!categories.length && (
          <p className="text-center text-muted py-5">
            No categories available.
          </p>
        )}
      </Container>

      {/* Original Static UI Styling */}
      <style>{`

        .all-categories-page {
          min-height: 80vh;
          background: #fff;
        }

        .all-cat-card {
          box-shadow: 0 2px 12px rgba(0,0,0,0.04);
          border: 1px solid #f2ece9 !important;
          cursor: pointer;
        }

        .all-cat-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 14px 30px rgba(233,30,99,0.13) !important;
          border-color: #f8bbd0 !important;
        }

        .all-cat-card:hover .all-cat-img {
          transform: scale(1.1);
        }

        .all-cat-arrow {
          text-align: center;
          padding-bottom: 14px;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .all-cat-card:hover .all-cat-arrow {
          opacity: 1;
        }

        @media (max-width: 576px) {
          .all-cat-img {
            max-height: 90px !important;
            max-width: 90px !important;
          }
        }

      `}</style>
    </section>
  );
}

export default AllCategoriesPage;
