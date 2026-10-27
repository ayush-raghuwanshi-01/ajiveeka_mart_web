import React from "react";
import { Container, Card } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "/assets";

const allCategories = [
  {
    id: "handloom",
    title: "Handloom",
    desc: "Sarees, Dupattas, Fabrics",
    img: `${IMAGE_URL}/images/categories/saree.png`,
    color: "#fff8f5",
  },
  {
    id: "fashion",
    title: "Fashion",
    desc: "Apparel, Jewelry, Accessories",
    img: `${IMAGE_URL}/images/categories/Fashion.png`,
    color: "#f8f5ff",
  },
  {
    id: "home-kitchen",
    title: "Home & Kitchen",
    desc: "Decor, Tableware, Essentials",
    img: `${IMAGE_URL}/images/categories/homeKitchen.png`,
    color: "#f5fff8",
  },
  {
    id: "ayurveda",
    title: "Ayurveda",
    desc: "Herbal Products, Wellness",
    img: `${IMAGE_URL}/images/categories/Ayurveda.png`,
    color: "#f5fdf0",
  },
  {
    id: "odop",
    title: "ODOP",
    desc: "One District One Product",
    img: `${IMAGE_URL}/images/categories/Odop.png`,
    color: "#fff5f5",
  },
  {
    id: "terracota",
    title: "Terracota",
    desc: "Clay Pots, Pottery, Earthenware",
    img: `${IMAGE_URL}/images/categories/Odop.png`,
    color: "#fff8f0",
  },
  {
    id: "tribal-painting",
    title: "Tribal Painting",
    desc: "Gond Art, Bhil Art, Wall Art",
    img: `${IMAGE_URL}/images/categories/Fashion.png`,
    color: "#fdfff5",
  },
  {
    id: "metal-crafts",
    title: "Metal Crafts",
    desc: "Brass, Copper, Dhokra Art",
    img: `${IMAGE_URL}/images/categories/homeKitchen.png`,
    color: "#f5f8ff",
  },
  {
    id: "medicine",
    title: "Medicine",
    desc: "Herbal, Ayurvedic, Natural Remedies",
    img: `${IMAGE_URL}/images/categories/Ayurveda.png`,
    color: "#f5fffc",
  },
];

function AllCategoriesPage() {
  const { t } = useTranslation();

  return (
    <section className="py-5 all-categories-page">
      <Container>
        {/* Page Header */}
        <div className="mb-4">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/" className="text-decoration-none" style={{ color: "#e91e63" }}>
                  Home
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                All Categories
              </li>
            </ol>
          </nav>
          <h2 className="fw-bold" style={{ color: "#1a1a1a", fontSize: "2rem" }}>
            {t("common.shopByCategories") || "Shop by Categories"}
          </h2>
          <p className="text-muted mt-1">
            Explore our wide range of authentic, handcrafted products from local artisans.
          </p>
        </div>

        {/* Divider */}
        <hr className="mb-4" style={{ borderColor: "#f0e0e0" }} />

        {/* Categories Grid */}
        <div className="row g-4">
          {allCategories.map((cat, idx) => (
            <div key={idx} className="col-12 col-sm-6 col-md-4 col-lg-3">
              <Link to={`/productlist/${cat.id}`} className="text-decoration-none">
                <Card
                  className="h-100 border-0 all-cat-card"
                  style={{
                    backgroundColor: cat.color,
                    borderRadius: "16px",
                    overflow: "hidden",
                    transition: "all 0.3s ease",
                    border: "1px solid #f2ece9 !important",
                  }}
                >
                  {/* Image Area */}
                  <div
                    className="d-flex justify-content-center align-items-center pt-4 pb-2"
                    style={{ minHeight: "140px" }}
                  >
                    <img
                      src={cat.img}
                      alt={cat.title}
                      className="all-cat-img"
                      style={{
                        maxHeight: "120px",
                        maxWidth: "120px",
                        objectFit: "contain",
                        filter: "drop-shadow(0px 6px 12px rgba(0,0,0,0.12))",
                        transition: "transform 0.3s ease",
                      }}
                    />
                  </div>

                  {/* Text Area */}
                  <Card.Body className="text-center pb-4">
                    <h5
                      className="fw-bold text-dark mb-1"
                      style={{ fontSize: "1.05rem" }}
                    >
                      {cat.title}
                    </h5>
                    <p
                      className="text-muted mb-0"
                      style={{ fontSize: "0.82rem", lineHeight: "1.4" }}
                    >
                      {cat.desc}
                    </p>
                  </Card.Body>

                  {/* Hover Overlay Arrow */}
                  <div className="all-cat-arrow">
                    <span style={{ color: "#e91e63", fontSize: "0.85rem", fontWeight: "600" }}>
                      Explore →
                    </span>
                  </div>
                </Card>
              </Link>
            </div>
          ))}
        </div>
      </Container>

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
