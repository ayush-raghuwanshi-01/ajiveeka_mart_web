import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Container, Row, Col, Card, Form, Spinner, Button, Pagination } from "react-bootstrap";
import { FaThLarge, FaList } from "react-icons/fa";
import axios from "axios";
import ProductCard from "./../components/ProductCard";
import { getCategories } from "../services/categoryService";
import CategoryAccordion from "./../components/CategoryAccordion";
import { useNavigate } from "react-router-dom";

/* ── icon map: category name → emoji icon ── */
const CATEGORY_ICON_MAP = {
  default:              "🛍️",
  "new category":       "✨",
  "fashion":            "👗",
  "home & kitchen":     "🏠",
  "home and kitchen":   "🏠",
  "electrical":         "⚡",
  "handloom product":   "🧵",
  "handloom":           "🧵",
  "stationary":         "📓",
  "stationery":         "📓",
  "construction":       "🏗️",
  "ayurveda products":  "🌿",
  "ayurveda":           "🌿",
  "uniform":            "👕",
  "woolen cloths":      "🧶",
  "woolen":             "🧶",
  "services":           "🔧",
  "medicinal plant based products": "🌱",
  "medicinal":          "🌱",
  "tech gadgets":       "💻",
  "toys & games":       "🎮",
  "toys and games":     "🎮",
  "collection":         "🗂️",
  "odop":               "⚙️",
  "beauty":             "💄",
  "art":                "🎨",
  "food":               "🍱",
  "handicraft":         "🏺",
  "agriculture":        "🌾",
  "health":             "💊",
};

function ProductList() {
  const navigate = useNavigate();

  const { t, i18n } = useTranslation();
  const { categoryId, subCategoryId, productIds } = useParams();

  const [categoryData, setCategoryData] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [categoryProductCounts, setCategoryProductCounts] = useState({});

  const [brand, setBrand] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [availability, setAvailability] = useState(false); //make it false for not filtering by quantity
  const [priceValue, setPriceValue] = useState(0);
  const [allProducts, setAllProducts] = useState([]);

  const [selectedCategoryIds, setSelectedCategoryIds] = useState([]);
  const [selectedSubCategoryIds, setSelectedSubCategoryIds] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  const [viewMode, setViewMode] = useState("grid"); // grid or list

  const imageBase = process.env.REACT_APP_API_URL;
  const apiBase = process.env.REACT_APP_API_URL;

  const DEFAULT_IMG = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;

  const normalizeImg = (url) => {
    if (!url) return DEFAULT_IMG;
    const u = String(url);
    if (u.startsWith("http://") || u.startsWith("https://")) return u;
    if (u.startsWith("/")) return `${imageBase}${u}`;
    return `${imageBase}/${u}`;
  };

  // ---------------- API ----------------
  const fetchProducts = async (mainCategoryId, subIds, productId) => {
    if (!mainCategoryId) return; // ❗ never call with invalid category

    setLoading(true);
    try {
      const subIdsArray = Array.isArray(subIds) ? subIds : [];
      const subCategoryIdsParam =
        subIdsArray.length > 0 ? subIdsArray.join(",") : null;

      const res = await axios.get(
        `${apiBase}/mpmart/fetchCategoryWiseInventoryProducts.do/${mainCategoryId}`,
        {
          params: {
            subCategoryIds: subCategoryIdsParam,
            brand,
            priceRange,
            sortBy,
            availability,
            priceValue,
            page: 0,
            size: 500,
            ...(productId && { productMasterIds: productId }) // ✅ only if exists
          },
        }
      );

      const { unwrapApiResponse } = await import("../utils/apiResponse");
      const data = unwrapApiResponse(res.data) || res.data;
      setCategoryData(data);

      let list = Array.isArray(data?.products) ? data.products : [];
      setAllProducts(list);
      setProducts(list);
      setCurrentPage(1);
    } catch (err) {
      console.error("Error fetching inventory products:", err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Load categories ----------------
  useEffect(() => {
    (async () => {
      try {
        const response = await getCategories();
        setCategories(Array.isArray(response) ? response : []);
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    })();
  }, []);

  // ---------------- Load product count for every active category ----------------

  useEffect(() => {
    const activeCategories = categories.filter(
      (category) => category.isEnabled === "Active" && category.id != null
    );

    if (activeCategories.length === 0) {
      setCategoryProductCounts({});
      return;
    }

    let isCancelled = false;

    const fetchAllCategoryProductCounts = async () => {
      const countEntries = await Promise.all(
        activeCategories.map(async (category) => {
          try {
            const response = await axios.get(
              `${apiBase}/mpmart/fetchCategoryWiseInventoryProducts.do/${category.id}`,
              {
                params: {
                  brand: "",
                  priceRange: "",
                  sortBy: "",
                  availability: false,
                  priceValue: 0,
                  page: 0,
                  // Only one product record is requested; totalElements gives the full count.
                  size: 1,
                },
              }
            );

            const payload =
              response.data?.data && typeof response.data.data === "object"
                ? response.data.data
                : response.data;
            const total = Number(
              payload?.totalElements ?? payload?.products?.length ?? 0
            );

            return [String(category.id), Number.isFinite(total) ? total : null];
          } catch (error) {
            console.error(
              `Error fetching product count for category ${category.id}:`,
              error
            );
            return [String(category.id), null];
          }
        })
      );

      if (!isCancelled) {
        setCategoryProductCounts(Object.fromEntries(countEntries));
      }
    };

    fetchAllCategoryProductCounts();

    return () => {
      isCancelled = true;
    };
  }, [categories, apiBase]);

  // ---------------- On route change ----------------
  useEffect(() => {
    if (!categoryId) return;

    const subIdsArray = subCategoryId
      ? String(subCategoryId).split(",").map((x) => x.trim())
      : [];

    setSelectedCategoryIds([String(categoryId)]);
    setSelectedSubCategoryIds(subIdsArray);

    fetchProducts(categoryId, subIdsArray, productIds);
  }, [categoryId, subCategoryId, productIds]);

  // ---------------- On filters change ----------------
  useEffect(() => {
    if (selectedCategoryIds.length > 0) {
      fetchProducts(
        selectedCategoryIds[0],
        selectedSubCategoryIds,
        productIds
      );
    }
  }, [selectedSubCategoryIds, brand, priceRange, sortBy, availability, priceValue]);

  // ---------------- Pagination ----------------
  const paginatedProducts = products.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(products.length / itemsPerPage);

  const handlePageChange = (pageNum) => {
    setCurrentPage(pageNum);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getCategoryTitle = () => {
    if (!categoryData) return t("products.allProducts");
    return i18n.language === "hi"
      ? categoryData.categoryNameHindi || categoryData.categoryName
      : categoryData.categoryName;
  };

  const getProductName = (prod) => {
    return i18n.language === "hi"
      ? prod.hindiName || prod.productName
      : prod.productName;
  };

  // ---------------- Filters ----------------
  const applyPriceFilter = (list) => {
    if (!priceRange) return list;
    return list.filter((p) => {
      const price = p.salePrice || 0;
      if (priceRange === "0-500") return price >= 0 && price <= 500;
      if (priceRange === "500-1000") return price > 500 && price <= 1000;
      if (priceRange === "1000-5000") return price > 1000 && price <= 5000;
      if (priceRange === "5000+") return price > 5000;
      return true;
    });
  };

  const applySorting = (list) => {
    if (!sortBy) return list;
    const sorted = [...list];
    if (sortBy === "newest")
      return sorted.sort(
        (a, b) => new Date(b.createdDate) - new Date(a.createdDate)
      );
    if (sortBy === "priceLowHigh")
      return sorted.sort(
        (a, b) => (a.salePrice || 0) - (b.salePrice || 0)
      );
    if (sortBy === "priceHighLow")
      return sorted.sort(
        (a, b) => (b.salePrice || 0) - (a.salePrice || 0)
      );
    return sorted;
  };

  const applyAvailability = (list) => {
    if (!availability) return list;
    return list.filter((p) => (p.quantityAvailable ?? 0) > 0);
  };

  useEffect(() => {
    let filtered = [...allProducts];
    filtered = applyAvailability(filtered);
    filtered = applyPriceFilter(filtered);
    filtered = applySorting(filtered);
    setProducts(filtered);
    setCurrentPage(1);
  }, [priceRange, sortBy, availability, allProducts]);
const clearFilters = () => {
  // reset filters
  setBrand("");
  setPriceRange("");
  setSortBy("");
  setAvailability(false);
  setPriceValue(0);

  // reset category selections
  setSelectedCategoryIds([]);
  setSelectedSubCategoryIds([]);

  // reset products
  setProducts([]);
  setAllProducts([]);

  // reset pagination
  setCurrentPage(1);

  
};


  // ---------------- UI (unchanged) ----------------
  return (
    <div style={{ backgroundColor: "#fff", minHeight: "100vh" }}>
      {/* ── Hero Section ── */}
      <div className="product-list-hero">
        <Container>
          <Row className="align-items-center">
            <Col xs={12} md={7} lg={8}>
              <h1 className="pl-hero-title">{getCategoryTitle()}</h1>
              <nav aria-label="breadcrumb">
                <ol className="breadcrumb pl-breadcrumb">
                  <li className="breadcrumb-item">
                    <Link to="/" className="pl-breadcrumb-link">Home</Link>
                  </li>
                  <li className="breadcrumb-item active pl-breadcrumb-active" aria-current="page">
                    {getCategoryTitle()}
                  </li>
                </ol>
              </nav>
            </Col>
            <Col xs={12} md={5} lg={4} className="text-end d-none d-md-flex justify-content-end align-items-end">
              <img
                src={`${process.env.PUBLIC_URL}/assets/images/shoopingBeg1.png`}
                alt="Shopping bags illustration"
                className="pl-hero-illustration"
              />
            </Col>
          </Row>
        </Container>
      </div>

      <Container className="mt-4 mb-5">
        <Row>
          {/* Sidebar */}
          <Col lg={3} md={4} className="mb-4">
            <Card className="filter-sidebar shadow-sm">
              <Card.Body>
                {/* FILTER TITLE */}
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="filter-main-title mb-0">
                    🔍 Filters
                  </h5>
                </div>

                {/* PRICE RANGE */}
                <div className="filter-group">
                  <h6 className="filter-group-title">⭐ Price Range</h6>
                  <div className="price-range-inputs">
                    <Form.Control
                      type="text"
                      placeholder="₹0 - ₹500"
                      size="sm"
                      readOnly
                      className="mb-2"
                      style={{ background: priceRange === "0-500" ? "#ffe4f0" : "#fff", cursor: "pointer" }}
                      onClick={() => setPriceRange("0-500")}
                    />
                    <Form.Control
                      type="text"
                      placeholder="₹500 - ₹1000"
                      size="sm"
                      readOnly
                      className="mb-2"
                      style={{ background: priceRange === "500-1000" ? "#ffe4f0" : "#fff", cursor: "pointer" }}
                      onClick={() => setPriceRange("500-1000")}
                    />
                    <Form.Control
                      type="text"
                      placeholder="₹1000 - ₹5000"
                      size="sm"
                      readOnly
                      className="mb-2"
                      style={{ background: priceRange === "1000-5000" ? "#ffe4f0" : "#fff", cursor: "pointer" }}
                      onClick={() => setPriceRange("1000-5000")}
                    />
                    <Form.Control
                      type="text"
                      placeholder="Above ₹5000"
                      size="sm"
                      readOnly
                      style={{ background: priceRange === "5000+" ? "#ffe4f0" : "#fff", cursor: "pointer" }}
                      onClick={() => setPriceRange("5000+")}
                    />
                  </div>
                </div>

                {/* <hr className="filter-divider" /> */}

                {/* SORTING */}
                {/* <div className="filter-group">
                  <h6 className="filter-group-title">📊 Sort Products</h6>
                  <Form.Select
                    size="sm"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="filter-select"
                  >
                    <option value="">Select</option>
                    <option value="newest">Newest</option>
                    <option value="priceLowHigh">Price Low → High</option>
                    <option value="priceHighLow">Price High → Low</option>
                  </Form.Select>
                </div> */}

                <hr className="filter-divider" />

                {/* AVAILABILITY */}
                <div className="filter-group">
                  <Form.Check
                    type="checkbox"
                    id="availability-check"
                    label="Only Show In Stock"
                    checked={availability}
                    onChange={(e) => setAvailability(e.target.checked)}
                    className="filter-checkbox"
                  />
                </div>

                <hr className="filter-divider" />

                {/* CATEGORY */}
                <div className="filter-group">
                  <h6 className="filter-group-title">
                    <span className="filter-cat-icon-heading">📂</span> Categories
                  </h6>

                  <ul className="pl-cat-list">
                    {categories
                      .filter((c) => c.isEnabled === "Active")
                      .map((cat) => {
                        const label =
                          i18n.language === "hi"
                            ? cat.categoryNameHindi || cat.categoryName
                            : cat.categoryName;

                        const iconKey = (cat.categoryName || "").toLowerCase().trim();
                        const icon = CATEGORY_ICON_MAP[iconKey] || CATEGORY_ICON_MAP["default"];
                        const isActive = selectedCategoryIds.includes(String(cat.id));
                        const productCount = categoryProductCounts[String(cat.id)];

                        return (
                          <React.Fragment key={cat.id}>
                            {/* Parent category row */}
                            <li
                              className={`pl-cat-item${isActive ? " pl-cat-item--active" : ""}`}
                              onClick={() => {
                                setSelectedCategoryIds([String(cat.id)]);
                                setSelectedSubCategoryIds([]);
                                navigate(`/productlist/${cat.id}`);
                              }}
                            >
                              <span className="pl-cat-icon">{icon}</span>
                              <span className="pl-cat-label">{label}</span>
                              {productCount !== undefined && productCount !== null && (
                                <span className="pl-cat-count">{productCount}</span>
                              )}
                            </li>

                            {/* Render the selected category's subcategories immediately below it */}
                            {isActive && (
                              <li
                                className="pl-subcat-list-item"
                                style={{
                                  listStyle: "none",
                                  width: "100%",
                                  margin: 0,
                                  padding: 0,
                                }}
                              >
                                <div className="pl-subcat-wrapper" style={{ width: "100%" }}>
                                  <CategoryAccordion
                                    categories={[cat]}
                                    selectedCategoryIds={selectedCategoryIds}
                                    handleCategoryToggle={() => {}}
                                    selectedSubCategoryIds={selectedSubCategoryIds}
                                    handleSubCategoryToggle={(subId) => {
                                      setSelectedSubCategoryIds((prev) => {
                                        const sid = String(subId);
                                        const newList = prev.includes(sid)
                                          ? prev.filter((x) => x !== sid)
                                          : [...prev, sid];

                                        navigate(
                                          `/productlist/${selectedCategoryIds[0]}/${newList.join(",")}`
                                        );

                                        return newList;
                                      });
                                    }}
                                    lang={i18n.language}
                                  />
                                </div>
                              </li>
                            )}
                          </React.Fragment>
                        );
                      })}
                  </ul>
                </div>

                <hr className="filter-divider" />

                {/* CLEAR FILTER */}
                <Button
                  className="clear-filters-btn w-100"
                  onClick={clearFilters}
                >
                  🔄 Clear Filters
                </Button>
              </Card.Body>
            </Card>
          </Col>

          {/* Products */}
          <Col lg={9} md={8}>
            {/* Products Header Bar */}
            <div className="products-header-bar mb-4">
              <div className="results-count">
                {products.length === 0 ? (
                  <>No products found in this category</>
                ) : (
                  <>
                    Showing{" "}
                    <strong>
                      {(currentPage - 1) * itemsPerPage + 1}
                      –
                      {Math.min(currentPage * itemsPerPage, products.length)}
                    </strong>{" "}
                    of <strong>{products.length}</strong> results
                  </>
                )}
              </div>
              <div className="d-flex align-items-center gap-3">
                {/* View Toggle */}
                <div className="view-toggle-group">
                  <Button
                    variant={viewMode === "grid" ? "pink" : "outline-pink"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className="view-toggle-btn"
                  >
                    <FaThLarge />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "pink" : "outline-pink"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                    className="view-toggle-btn"
                  >
                    <FaList />
                  </Button>
                </div>

                {/* Sort Dropdown */}
                <Form.Select
                  size="sm"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="sort-dropdown"
                  style={{ width: "auto" }}
                >
                  <option value="">Sort by: Popularity</option>
                  <option value="newest">Newest First</option>
                  <option value="priceLowHigh">Price: Low to High</option>
                  <option value="priceHighLow">Price: High to Low</option>
                </Form.Select>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
              </div>
            ) : paginatedProducts.length === 0 ? (
              <div className="text-center py-5 no-products-found">
                <div className="no-products-icon mb-3">📦</div>
                <h5 className="fw-semibold text-muted">
                  No Products Found
                </h5>
                <p className="text-secondary mt-2">
                  Try changing filters or select another category.
                </p>
              </div>
            ) : (
              <>
                <Row className={viewMode === "grid" ? "" : "g-3"}>
                  {paginatedProducts.map((prod) => {
                    const fallbackImages =
                      prod.images && prod.images.length
                        ? prod.images
                        : [
                          prod.imageUrl1,
                          prod.imageUrl2,
                          prod.imageUrl3,
                          prod.imageUrl4,
                          prod.imageUrl5,
                        ].filter(Boolean);

                    const images = (fallbackImages || []).map(normalizeImg);

                    return (
                      <Col
                        key={prod.inventoryId}
                        xs={12}
                        sm={viewMode === "grid" ? 6 : 12}
                        lg={viewMode === "grid" ? 4 : 12}
                        xl={viewMode === "grid" ? 3 : 12}
                        className="mb-4"
                      >
                        <ProductCard
                          id={prod.inventoryId}
                          productId={prod.productMasterId}
                          name={getProductName(prod)}
                          category={getCategoryTitle()}
                          salePrice={prod.salePrice}
                          mrpWithGst={prod.mrpWithGst}
                          hasDiscount={prod.hasDiscount}
                          discountPercent={prod.discountPercent}
                          image={images[0] || DEFAULT_IMG}
                          images={images}
                          rating={Number(prod.avgRating) || 0}
                          reviews={Number(prod.totalReviews) || 0}
                          disableCardClick={true}
                          quantityAvailable={prod.quantityAvailable}
                          shgGroupName={prod.shgGroupName}
                          districtName={prod.districtName}
                        />
                      </Col>
                    );
                  })}
                </Row>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="d-flex justify-content-center mt-5">
                    <Pagination className="modern-pagination">
                      <Pagination.First 
                        onClick={() => handlePageChange(1)}
                        disabled={currentPage === 1}
                      />
                      <Pagination.Prev 
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                      />
                      
                      {[...Array(totalPages)].map((_, idx) => {
                        const pageNum = idx + 1;
                        // Show first, last, current, and adjacent pages
                        if (
                          pageNum === 1 ||
                          pageNum === totalPages ||
                          (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                        ) {
                          return (
                            <Pagination.Item
                              key={pageNum}
                              active={pageNum === currentPage}
                              onClick={() => handlePageChange(pageNum)}
                            >
                              {pageNum}
                            </Pagination.Item>
                          );
                        } else if (
                          pageNum === currentPage - 2 ||
                          pageNum === currentPage + 2
                        ) {
                          return <Pagination.Ellipsis key={pageNum} disabled />;
                        }
                        return null;
                      })}
                      
                      <Pagination.Next 
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      />
                      <Pagination.Last 
                        onClick={() => handlePageChange(totalPages)}
                        disabled={currentPage === totalPages}
                      />
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default ProductList;
