import React, { useEffect, useState } from "react";
import { Container, Card } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getCategories } from "../services/categoryService";

const IMAGE_URL =
  process.env.REACT_APP_API_URL ||
  process.env.REACT_APP_IMAGE_BASE_URL ||
  "/assets";

function CategorySection() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await getCategories();
        console.log("Categories received:", data);
        setCategories(data);
      } catch (error) {
        console.error("Failed to load Categories : ", error);
      } finally {
        setLoading(false);
      }
    };
    loadCategories();
  }, []);

  if (loading) {
    return (
      <section className="py-4 bg-white">
        <Container>
          <p className="text-center text-muted">Loading Categories...</p>
        </Container>
      </section>
    );
  }

  return (
    <section className="py-4 bg-white">
      <Container>
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3
            className="fw-bold m-0"
            style={{ fontSize: "1.5rem", color: "#1a1a1a" }}
          >
            {t("common.shopByCategories") || "Shop by Categories"}
          </h3>
          <button
            className="btn rounded-pill fw-semibold px-4 view-all-btn"
            onClick={() => navigate("/categories")}
          >
            {t("common.viewAll") || "View All"}
          </button>
        </div>

        {/* Categories Row (Dynamic mapping from API) */}
        <div className="d-flex overflow-auto hide-scrollbar category-scroll-container gap-3 pb-3">
          {categories.slice(0, 5).map((cat, idx) => {
            const imageUrl = cat.defaultImage
              ? `${IMAGE_URL}${encodeURI(cat.defaultImage)}`
              : "";
            const categoryKey = cat.categoryName || idx;

            return (
              <div
                key={categoryKey}
                style={{
                  minWidth: "200px",
                  minHeight: "180px",
                  flex: "1",
                  paddingTop: "5px",
                }}
              >
                <Link
                  to={`/productlist/${cat.id}`}
                  className="text-decoration-none"
                >
                  <Card
                    className="border-0 h-100 category-card-modern"
                    style={{
                      backgroundColor: "#faf6f4", 
                      borderRadius: "14px",
                      overflow: "hidden",
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div className="d-flex h-100 align-items-center position-relative">
                      {/* Text Content */}
                      <div className="p-3 pe-1">
                        <h5
                          className="fw-bold text-dark mb-2"
                          style={{ fontSize: "1.1rem" }}
                        >
                          {cat.categoryName}
                        </h5>
                        <p
                          className="text-muted mb-0"
                          style={{ fontSize: "0.85rem", lineHeight: "1.4" }}
                        >
                          {cat.description || "Explore Products"}
                        </p>
                      </div>
                      {/* Image Content */}
                      <div
                        className="d-flex justify-content-end align-items-center pe-2 h-100"
                        style={{ flex: "1 1 45%" }}
                      >
                        {imageUrl && (
                          <img
                            src={imageUrl}
                            alt={cat.categoryName}
                            className="category-img-modern"
                            onError={(e) => {
                              console.error("Failed to Load Image", imageUrl);
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              </div>
            );
          })}
        </div>
      </Container>

      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .view-all-btn {
          color: #e91e63;
          border: 1.5px solid #e91e63;
          background: transparent;
          font-size: 0.88rem;
          transition: all 0.25s ease;
        }
        .view-all-btn:hover {
          background: #e91e63;
          color: #fff;
        }
        .category-card-modern {
          box-shadow: 0 2px 10px rgba(0,0,0,0.02);
          border: 1px solid #f2ece9 !important;
        }
        .category-card-modern:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 25px rgba(233,30,99,0.12) !important;
          border-color: #f8bbd0 !important;
        }
        .category-img-modern {
          max-height: 110px;
          max-width: 110px;
          object-fit: contain;
          transition: transform 0.3s ease;
          filter: drop-shadow(0px 8px 12px rgba(0,0,0,0.1));
        }
        .category-card-modern:hover .category-img-modern {
          transform: scale(1.08);
        }
        @media (max-width: 768px) {
          .category-scroll-container > div {
            min-width: 240px !important;
          }
          .category-img-modern {
            max-height: 90px;
            max-width: 90px;
          }
        }
      `}</style>
    </section>
  );
}

export default CategorySection;
