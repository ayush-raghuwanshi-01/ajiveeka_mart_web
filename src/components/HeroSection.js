

import React, { useState, useEffect } from "react";
import { Container, Row, Col } from "react-bootstrap";
import "./HeroSection.css"; // ✅ Add styles here
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { getCategories } from "../services/categoryService";
import { fetchProductList } from "../services/productService";

import bannerBg from '../assets/images/bannerimg.png';
import bannerRight from '../assets/images/bannerRight.png';
import { MdOutlineVerifiedUser, MdOutlineShoppingBag, MdPeopleOutline } from "react-icons/md";
import { FiSearch } from "react-icons/fi";

function HeroSection() {

  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState([]);

  const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "/assets";

  const { t } = useTranslation();

  const [categories, setCategories] = useState([]);
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState("");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const slides = [
    {
      image: bannerBg,
      title: t("common.title1"),
      subtitle: t("common.subTitle1"),
      showSearch: true,
      loading: "eager", // First slide loads immediately
    },
    // {
    //   image: `${IMAGE_BASE_URL}/images/DIDI CAFE CM House Bhopal.jpg`,
    //   title: t("common.title2"),
    //   subtitle: t("common.subTitle2"),
    //   showSearch: false,
    //   loading: "lazy",
    // },
    // {
    //   image: `${IMAGE_BASE_URL}/images/DIDI CAFE Vikas Bhavan.jpg`,
    //   title: t("common.title3"),
    //   subtitle: t("common.subTitle3"),
    //   showSearch: false,
    //   loading: "lazy",
    // },
  ];

  useEffect(() => {

    const loadInitialData = async () => {
      try {
        // existing category call
        const categoryData = await getCategories();
        setCategories(flattenCategories(categoryData));

        // NEW: product API call
        const productData = await fetchProductList();
        setProducts(productData || []);

      } catch (err) {
        console.error("Error loading search data:", err);
      }
    };

    loadInitialData();
  }, []);


  const flattenCategories = (data = []) => {
    const result = [];

    data.forEach((parent) => {
      if (parent?.categoryName) {
        result.push({
          id: parent.id,
          name: parent.categoryName.trim(),
          parentId: parent.parentId,
          type: "PARENT",
        });
      }

      if (Array.isArray(parent.childList)) {
        parent.childList.forEach((child) => {
          if (child?.categoryName) {
            result.push({
              id: child.id,
              name: child.categoryName.trim(),
              parentId: parent.id,
              type: "CHILD",
            });
          }
        });
      }
    });

    return result;
  };

  const filteredCategories = categories.filter((cat) => {
    const text = cat?.name || "";
    return (
      text.toLowerCase().includes(searchText.toLowerCase()) &&
      !selectedCategories.some((c) => c.id === cat.id)
    );
  });

  const filteredProducts = products.filter((p) => {
    const text = p?.productName || "";
    return (
      text.toLowerCase().includes(searchText.toLowerCase()) &&
      !selectedProduct?.some((sp) => sp.id === p.id)
    );
  });



  const addCategory = (cat) => {
    console.log(cat)
    setSelectedCategories([...selectedCategories, cat]);
    setSearchText("");
    setShowDropdown(false);
  };

  const addProduct = (product) => {
    setSelectedProduct((prev) => [...prev, product]);

    // DO NOT AUTO SELECT CATEGORY
    // Just keep the product

    setSearchText("");
    setShowDropdown(false);
  };





  const removeCategory = (id) => {
    setSelectedCategories(selectedCategories.filter((c) => c.id !== id));
    // setSelectedProduct(null);
  };

  const handleSearch = () => {

    //NEW PRODUCT LOGIC (ADDED)

    if (selectedProduct.length > 0) {
      const p = selectedProduct[0];

      const parentId = p.category.parentId;
      const subIds = p.category.id;
      const productIds = selectedProduct.map(p => p.id).join(",");

      navigate(`/productlist/${parentId}/${subIds}/${productIds}`);
      return;
    }



    if (!selectedCategories.length) return;

    // Parent categories selected
    const parents = selectedCategories.filter(c => c.type === "PARENT");

    // Sub-categories selected
    const children = selectedCategories.filter(c => c.type === "CHILD");

    // Case 1: Only parent selected
    if (parents.length && !children.length) {
      navigate(`/productlist/${parents[0].id}`);
      return;
    }

    // Case 2: Sub-categories selected
    if (children.length) {
      // Take parentId from first child (all children belong to same parent ideally)
      const parentId = children[0].parentId;

      const subIds = children.map(c => c.id).join(",");
      navigate(`/productlist/${parentId}/${subIds}`);
      return;
    }
  };

  const slide = slides[0];

  const formatTitle = (titleText) => {
    if (!titleText) return "";
    const text = titleText.toUpperCase();
    const highlightWords = ["MADHYA PRADESH", "MADHYA PRADESH.", "मध्य प्रदेश", "मध्य प्रदेश।"];

    for (const word of highlightWords) {
      const idx = text.indexOf(word.toUpperCase());
      if (idx !== -1) {
        return (
          <>
            {text.substring(0, idx)}
            <span className="highlight-text">{text.substring(idx, idx + word.length)}</span>
            {text.substring(idx + word.length)}
          </>
        );
      }
    }

    return text;
  };

  return (
    <div className="hero-section" style={{ backgroundImage: `url(${slide.image})` }}>
      <Container className="h-100">
        <Row className="h-100 align-items-center">
          <Col lg={7} md={12} className="hero-left-content">
            <h1 className="hero-title">{formatTitle(slide.title)}</h1>
            <p className="hero-subtitle">{slide.subtitle}</p>

            {slide.showSearch && (
              <div className="hero-search-wrapper position-relative">
                <div className="multi-select-input">
                  {/* CATEGORY CHIPS */}
                  {selectedCategories.map((cat) => (
                    <span key={`cat-${cat.id}`} className="selected-chip">
                      {cat.name}
                      <span
                        className="remove-chip"
                        onClick={() => removeCategory(cat.id)}
                      >
                        ×
                      </span>
                    </span>
                  ))}

                  {/* PRODUCT CHIPS */}
                  {selectedProduct.map((prod) => (
                    <span
                      key={`prod-${prod.id}`}
                      className="selected-chip product-chip"
                    >
                      {prod.productName}
                      <span
                        className="remove-chip"
                        onClick={() =>
                          setSelectedProduct(selectedProduct.filter(p => p.id !== prod.id))
                        }
                      >
                        ×
                      </span>
                    </span>
                  ))}

                  <input
                    type="text"
                    className="search-input"
                    placeholder={
                      selectedCategories.length || selectedProduct.length ? "" : t("ui.searchPlaceholder")
                    }
                    value={searchText}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                  />
                </div>

                <button className="btn hero-btn" onClick={handleSearch}>
                  <FiSearch className="me-2" style={{ fontSize: '1.2rem' }} /> {t("ui.search")}
                </button>

                {showDropdown && searchText && (filteredCategories.length > 0 || filteredProducts.length > 0) && (
                  <div className="autocomplete-dropdown">
                    {filteredCategories.map((cat) => (
                      <div
                        key={cat.id}
                        className={`autocomplete-item ${cat.type === "PARENT" ? "parent" : "child"}`}
                        onClick={() => addCategory(cat)}
                      >
                        <span className="item-name">{cat.name}</span>
                        {cat.type === "PARENT" && (
                          <span className="item-tag">Category</span>
                        )}
                      </div>
                    ))}
                    {/* PRODUCT RESULTS */}
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        className="autocomplete-item product"
                        onClick={() => addProduct(product)}
                      >
                        <span className="item-name">{product.productName}</span>
                        <span className="item-tag">Product</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Feature Strip */}
            <div className="hero-features mt-4 d-flex flex-wrap gap-4">
              <div className="feature-item d-flex align-items-center gap-2">
                <MdOutlineVerifiedUser className="feature-icon" />
                <div className="feature-text">
                  <h6 className="mb-0 fw-bold">{t("ui.authenticProducts")}</h6>
                  <p className="mb-0 text-muted small">{t("ui.madeByArtisans")}</p>
                </div>
              </div>
              <div className="feature-item d-flex align-items-center gap-2">
                <MdPeopleOutline className="feature-icon" />
                <div className="feature-text">
                  <h6 className="mb-0 fw-bold">{t("ui.empoweringWomen")}</h6>
                  <p className="mb-0 text-muted small">{t("ui.supportingLivelihoods")}</p>
                </div>
              </div>
              <div className="feature-item d-flex align-items-center gap-2">
                <MdOutlineShoppingBag className="feature-icon" />
                <div className="feature-text">
                  <h6 className="mb-0 fw-bold">{t("ui.secureShopping")}</h6>
                  <p className="mb-0 text-muted small">{t("ui.safeTrusted")}</p>
                </div>
              </div>
            </div>
          </Col>

          <Col lg={5} md={12} className="hero-right-content d-none d-lg-block text-center position-relative">
            <img src={bannerRight} alt="Inspiring Women" className="img-fluid banner-right-img" />
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default HeroSection;
