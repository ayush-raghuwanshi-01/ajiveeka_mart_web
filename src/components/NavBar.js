import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import {
  Navbar,
  Nav,
  Container,
  NavDropdown,
  Button,
  Form,
  Badge,
  OverlayTrigger, Tooltip,
  Dropdown
} from "react-bootstrap";
import {
  FaSearch, FaShoppingCart, FaTimes, FaClipboardList,
  FaGlobe, FaChevronDown, FaWheelchair, FaUser,
  FaUserPlus, FaHome, FaLayerGroup, FaRegCircle,
  FaThLarge, FaBorderAll, FaShoppingBag,
  FaCoffee, FaLeaf, FaUserCircle, FaBolt, FaTag,
  FaSun, FaMoon, FaHeart, FaPalette, FaGem, FaGift,
  FaBoxOpen, FaStore, FaFeatherAlt, FaFire, FaCube,
  FaHandHoldingHeart, FaSeedling, FaSprayCan, FaMapMarkedAlt,
} from "react-icons/fa";
import { useWishlist } from "../context/WishlistContext";
import { getCategories } from "../services/categoryService";
import { useAuth } from "../context/AuthContext";
import { LogoutModal } from "./Modal/LogoutModal";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { clearCart, deleteCartFromBackend } from "../store/cartSlice";
import { useLocation, useNavigate, Link } from "react-router-dom";

/** Curated craft/marketplace icons — any new category gets a stable pick from this set. */
const DYNAMIC_CAT_ICONS = [
  FaPalette,
  FaGem,
  FaSeedling,
  FaGift,
  FaBoxOpen,
  FaStore,
  FaFeatherAlt,
  FaFire,
  FaCube,
  FaHandHoldingHeart,
  FaSprayCan,
  FaShoppingBag,
  FaLeaf,
  FaBorderAll,
  FaTag,
  FaBolt,
];

function hashToIconIndex(key) {
  const s = String(key ?? "cat");
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h) % DYNAMIC_CAT_ICONS.length;
}

function renderCatIcon(Icon) {
  return (
    <span className="cat-icon-wrap" aria-hidden="true">
      <Icon className="cat-icon" />
    </span>
  );
}

function NavBar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, logoutUser } = useAuth();
  const [showSearch, setShowSearch] = useState(false);
  const [categories, setCategories] = useState([]);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const location = useLocation();
  const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;

  const cartCount = useSelector((state) => {
    const uniqueIds = new Set(state.cart.items.map(item => item.id));
    return uniqueIds.size;
  });
  const { wishlistCount } = useWishlist();

  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const [darkMode, setDarkMode] = useState(localStorage.getItem("theme") === "dark");
  const [fontSize, setFontSize] = useState(16);
  const [isSticky, setIsSticky] = useState(false);
  const a11yBarRef = useRef(null);
  const [a11yBarHeight, setA11yBarHeight] = useState(0);

  useEffect(() => {
    const el = a11yBarRef.current;
    if (!el) return undefined;

    const measure = () => {
      const height = el.offsetHeight || 0;
      setA11yBarHeight(height);
      document.documentElement.style.setProperty("--a11y-bar-height", `${height}px`);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 180) {
        setIsSticky(true);
      } else {
        setIsSticky(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.documentElement.removeAttribute("data-theme");
    if (darkMode) {
      document.body.classList.add("bg-dark", "text-light");
    } else {
      document.body.classList.remove("bg-dark", "text-light");
    }
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    document.body.style.fontSize = "";
    document.documentElement.style.fontSize = `${fontSize}px`;
  }, [fontSize]);

  const toggleTheme = () => setDarkMode((prev) => !prev);
  const increaseFont = () => setFontSize((prev) => Math.min(prev + 2, 24));
  const decreaseFont = () => setFontSize((prev) => Math.max(prev - 2, 12));
  const resetFont = () => setFontSize(16);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    i18n.changeLanguage(newLang);
    localStorage.setItem("lang", newLang);
  };

  useEffect(() => {
    const savedLang = localStorage.getItem("lang");
    if (savedLang) i18n.changeLanguage(savedLang);
  }, [i18n]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, []);

  const getName = (item) => {
    if (lang === "hi" && item.categoryNameHindi) {
      return item.categoryNameHindi;
    }
    return item.categoryName;
  };

  useEffect(() => {
    if (location.state?.from === "paymentResult") {
      dispatch(clearCart());
    }
  }, [location.state, dispatch]);

  /** Prefer known keywords; otherwise stable hash so new client categories still look intentional. */
  const getCategoryIcon = (cat) => {
    const name = (cat?.categoryName || "").toLowerCase();
    const key = cat?.id ?? name;

    if (name.includes("handloom") || name.includes("textile") || name.includes("cloth")) {
      return renderCatIcon(FaBorderAll);
    }
    if (name.includes("fashion") || name.includes("clothing") || name.includes("apparel")) {
      return renderCatIcon(FaShoppingBag);
    }
    if (name.includes("paint") || name.includes("art") || name.includes("tribal")) {
      return renderCatIcon(FaPalette);
    }
    if (name.includes("metal") || name.includes("jewel") || name.includes("brass")) {
      return renderCatIcon(FaGem);
    }
    if (name.includes("incense") || name.includes("agarbatti") || name.includes("agarbati")) {
      return renderCatIcon(FaFire);
    }
    if (name.includes("terracot") || name.includes("pottery") || name.includes("clay")) {
      return renderCatIcon(FaCube);
    }
    if (name.includes("home") || name.includes("kitchen")) {
      return renderCatIcon(FaCoffee);
    }
    if (name.includes("ayurveda") || name.includes("health") || name.includes("medicinal")) {
      return renderCatIcon(FaLeaf);
    }
    if (name.includes("food") || name.includes("agro") || name.includes("agricultur") || name.includes("seed")) {
      return renderCatIcon(FaSeedling);
    }
    if (name.includes("electrical") || name.includes("gadget")) {
      return renderCatIcon(FaBolt);
    }

    return renderCatIcon(DYNAMIC_CAT_ICONS[hashToIconIndex(key)]);
  };

  return (
    <div className="header-wrapper">
      {/* Top Bar */}
      <div className="top-bar-custom d-none d-lg-flex bg-dark-blue" ref={a11yBarRef}>
        <Container fluid className="px-4 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center top-bar-left">
            <img src={`${IMAGE_URL}/images/India_flag_300.png`} width="20" alt="India Flag" className="me-2" />
            <span className="text-white text-sm">Government of India</span>
          </div>
          <div className="d-flex align-items-center top-bar-right gap-2">
            <button className="btn btn-sm btn-light font-btn" onClick={increaseFont}>
              {t("common.fontMax") || "A+"}
            </button>
            <button className="btn btn-sm btn-light font-btn" onClick={decreaseFont}>
              {t("common.fontMin") || "A-"}
            </button>
            <button className="btn btn-sm btn-light font-btn" onClick={resetFont}>
              {t("common.fontNormal") || "A"}
            </button>

            <select
              className="form-select form-select-sm w-auto lang-select"
              onChange={handleLanguageChange}
              value={i18n.language}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
            </select>

            <button className="btn btn-sm btn-light theme-btn" onClick={toggleTheme}>
              {darkMode ? <FaSun /> : <FaMoon />}
            </button>

            <Dropdown align="end">
              <Dropdown.Toggle variant="light" size="sm" id="dropdown-more" className="more-dropdown">
                More
              </Dropdown.Toggle>

              <Dropdown.Menu>
                <Dropdown.Item href="#main-content">{t("ui.skipToContent")}</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </Container>
      </div>
      <div className="top-bar-spacer d-none d-lg-block" style={{ height: a11yBarHeight }} aria-hidden="true" />

      {/* Middle Bar */}
      <div className="middle-bar-custom bg-white border-bottom">
        <Container fluid className="px-4 d-flex justify-content-between align-items-center flex-wrap">
          <div className="d-flex align-items-center middle-bar-logos">
            <img src={`${IMAGE_URL}/images/aajeevika_logo_blue.png`} width="60" height="74" className="me-1" alt="Mp Govt" />
            <img src={`${IMAGE_URL}/images/logo4.png`} width="165" alt="Aajeevika Mart" />
          </div>
          <div className="d-flex align-items-center right-actions gap-3 mt-3 mt-md-0">
            {/* Wishlist icon (desktop) */}
            <OverlayTrigger
              placement="bottom"
              overlay={<Tooltip id="wishlist-tooltip">Wishlist</Tooltip>}
            >
              <div className="position-relative d-none d-lg-block">
                <Link to="/wishlist" className="fs-3" style={{ color: "#e91e63" }}>
                  <FaHeart />
                  {wishlistCount > 0 && <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle badge-custom">{wishlistCount}</Badge>}
                </Link>
              </div>
            </OverlayTrigger>

            {/* Cart icon in middle bar (desktop) */}
            <OverlayTrigger
              placement="bottom"
              overlay={<Tooltip id="cart-tooltip">Cart</Tooltip>}
            >
              <div className="position-relative d-none d-lg-block me-3">
                <Link to="/cart" className="text-danger cart-icon-wrapper fs-3">
                  <FaShoppingCart />
                  {cartCount > 0 && <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle badge-custom">{cartCount}</Badge>}
                </Link>
              </div>
            </OverlayTrigger>

            {/* Login/Signup Buttons */}
            {!user ? (
              <div className="auth-buttons d-flex gap-3">
                <Button variant="outline-danger" className="btn-login d-flex align-items-center rounded-pill px-4" onClick={() => navigate("/login")}>
                  <FaUser className="me-2" /> {t("common.login")}
                </Button>
                <Button variant="danger" className="btn-signup d-flex align-items-center rounded-pill px-4" onClick={() => navigate("/usertypeselection")}>
                  <FaUserPlus className="me-2" /> {t("common.signup")}
                </Button>
              </div>
            ) : (
              <div className="user-actions d-flex align-items-center gap-4">
                <OverlayTrigger placement="bottom" overlay={<Tooltip id="order-history-tooltip">Order History</Tooltip>}>
                  <Nav.Link as={Link} to="/orderhistory" className="text-dark"><FaClipboardList size={24} /></Nav.Link>
                </OverlayTrigger>

                <OverlayTrigger placement="bottom" overlay={<Tooltip id="profile-tooltip">Profile</Tooltip>}>
                  <NavDropdown align="end" title={<FaUserCircle size={28} className="text-dark" />} id="profile-dropdown" className="nav-item-link no-caret p-0">
                    <NavDropdown.Item as={Link} to="/edit-profile">Edit Profile</NavDropdown.Item>
                    <NavDropdown.Divider />
                    <NavDropdown.Item as={Link} to="/changepassword">Change Password</NavDropdown.Item>
                    <NavDropdown.Divider />
                    <button onClick={() => setShowLogoutModal(true)} className="dropdown-item text-danger fw-semibold">{t("common.logout")}</button>
                  </NavDropdown>
                </OverlayTrigger>
              </div>
            )}
          </div>
        </Container>
      </div>

      {/* Main Navbar */}
      <div className={`navbar-placeholder ${isSticky ? "active" : ""}`}></div>
      <Navbar expand="lg" className={`main-navbar-custom bg-white py-1 ${isSticky ? 'sticky-nav shadow' : 'shadow-sm'}`}>
        <Container fluid className="px-4">
          <Navbar.Toggle aria-controls="menu-bar" />

          {/* Mobile Wishlist + Cart */}
          <div className="d-flex align-items-center ms-auto d-lg-none">
            <div className="position-relative me-3">
              <Link to="/wishlist" className="fs-4" style={{ color: "#e91e63" }}>
                <FaHeart />
                {wishlistCount > 0 && (
                  <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle badge-custom">
                    {wishlistCount}
                  </Badge>
                )}
              </Link>
            </div>
            <div className="position-relative">
              <Link to="/cart" className="text-danger fs-4">
                <FaShoppingCart />
                {cartCount > 0 && (
                  <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle badge-custom">
                    {cartCount}
                  </Badge>
                )}
              </Link>
            </div>
          </div>

          <Navbar.Collapse id="menu-bar">
            <Nav className="w-100 align-items-center flex-nowrap overflow-auto hide-scrollbar nav-links-container py-2 py-lg-0">
              {/* Nav Links */}
              <Nav.Link as={Link} to="/" className={`nav-item-link ${location.pathname === '/' ? 'active' : ''}`}>
                {renderCatIcon(FaHome)} <span>{t("common.home")}</span>
              </Nav.Link>

              {categories.slice(0, 5).map((cat) => {
                const isActive = location.pathname.includes(`/productlist/${cat.id}`);
                return (
                  <Nav.Link
                    as={Link}
                    key={cat.id}
                    to={`/productlist/${cat.id}`}
                    className={`nav-item-link ${isActive ? "active" : ""}`}
                  >
                    {getCategoryIcon(cat)} <span>{getName(cat)}</span>
                  </Nav.Link>
                );
              })}
              {/* Collection — all categories */}
              <NavDropdown title={<>{renderCatIcon(FaLayerGroup)} <span>{t("common.collection")}</span></>} id="category-dropdown" className="nav-item-link dropdown-hover">
                {categories.map(cat =>
                  cat.childList?.length ? (
                    <NavDropdown key={cat.id} title={getName(cat)} drop="end" className="dropdown-submenu-item has-child-menu">
                      {cat.childList.map(sub => (
                        <NavDropdown.Item as={Link} key={sub.id} to={`/productlist/${cat.id}/${sub.id}`} className="dropdown-submenu-item">
                          {getName(sub)}
                        </NavDropdown.Item>
                      ))}
                    </NavDropdown>
                  ) : (
                    <NavDropdown.Item as={Link} key={cat.id} to={`/productlist/${cat.id}`} className="dropdown-submenu-item">
                      {getName(cat)}
                    </NavDropdown.Item>
                  )
                )}
              </NavDropdown>

              <Nav.Link as={Link} to="/odop" className={`nav-item-link ${location.pathname === '/odop' ? 'active' : ''}`}>
                {renderCatIcon(FaMapMarkedAlt)} <span>{t("common.odop")}</span>
              </Nav.Link>
            </Nav>
          </Navbar.Collapse>
        </Container>

        {showSearch && (
          <div className="search-floating bg-white shadow rounded p-2 position-absolute top-100 start-50 translate-middle-x">
            <Form className="d-flex flex-grow-1">
              <Form.Control placeholder={t("ui.searchShort")} className="me-2" autoFocus />
              <Button variant="dark">{t("ui.search")}</Button>
            </Form>
            <Button variant="outline-danger" size="sm" className="ms-2" onClick={() => setShowSearch(false)}><FaTimes /></Button>
          </div>
        )}

        <LogoutModal show={showLogoutModal} onClose={() => setShowLogoutModal(false)} onConfirm={() => logoutUser("manual")} />
      </Navbar>

      <style>{`
        /* Header Sticky Wrapper */
        .header-wrapper {
          width: 100%;
          background-color: #fff;
        }

        /* Sticky Nav transition and placeholder */
        .navbar-placeholder {
          display: none;
          height: 60px; /* matches approximate height of navbar */
        }
        .navbar-placeholder.active {
          display: block;
        }

        .main-navbar-custom {
          width: 100%;
          transition: all 0.3s ease-in-out;
          z-index: 1040;
        }

        .sticky-nav {
          position: fixed;
          top: 0;
          left: 0;
          animation: slideDown 0.3s ease-in-out forwards;
        }

        @media (min-width: 992px) {
          .top-bar-custom {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 1050;
          }

          .sticky-nav {
            top: var(--a11y-bar-height, 0px);
          }
        }

        @keyframes slideDown {
          from {
            transform: translateY(-100%);
          }
          to {
            transform: translateY(0);
          }
        }

        /* Top Bar */
        .bg-dark-blue {
          background-color: #1a1f3c;
          padding: 6px 0;
        }

        .text-sm {
          font-size: 0.85rem;
        }

        .cursor-pointer {
          cursor: pointer;
        }

        .hover-text-pink {
          transition: color 0.2s ease;
        }
        
        .hover-text-pink:hover {
          color: #e91e63 !important;
        }

        /* Buttons */
        .btn-login {
          border-color: #e91e63 !important;
          color: #e91e63 !important;
          font-weight: 500;
          transition: all 0.3s ease;
        }

        .btn-login:hover {
          background-color: #fce4ec !important;
        }

        .btn-signup {
          background-color: #e91e63 !important;
          border-color: #e91e63 !important;
          font-weight: 500;
          transition: all 0.3s ease;
        }

        .btn-signup:hover {
          background-color: #d81b60 !important;
          border-color: #d81b60 !important;
        }

        /* Navigation Links */
        .nav-links-container {
          gap: 8px;
        }

        .nav-item-link {
          color: #444 !important;
          font-weight: 600;
          font-size: 0.95rem;
          padding: 8px 18px !important;
          border-radius: 50px !important;
          display: flex !important;
          align-items: center !important;
          transition: all 0.3s ease;
          text-decoration: none !important;
        }

        .nav-item-link:hover {
          color: #e91e63 !important;
          background-color: #fcfcfc;
          text-decoration: none !important;
        }

        /* Active State */
        .nav-item-link.active {
          background-color: #e91e63 !important;
          color: #fff !important;
          box-shadow: 0 4px 10px rgba(233, 30, 99, 0.2);
        }

        .cat-icon-wrap {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 1.55rem;
          height: 1.55rem;
          margin-right: 0.4rem;
          border-radius: 50%;
          background: #f3f4f6;
          flex-shrink: 0;
          transition: background 0.2s ease, color 0.2s ease;
        }

        .cat-icon {
          margin: 0 !important;
          color: #6b7280;
          font-size: 0.78rem;
        }

        .nav-item-link.active .cat-icon-wrap {
          background: rgba(255, 255, 255, 0.28);
        }

        .nav-item-link.active .cat-icon {
          color: #fff !important;
        }

        .nav-item-link:hover .cat-icon-wrap {
          background: #fce4ec;
        }

        .nav-item-link:hover .cat-icon {
          color: #e91e63;
        }

        .nav-item-link.dropdown.active > a .cat-icon-wrap {
          background: rgba(255, 255, 255, 0.28);
        }

        .nav-item-link.dropdown > a:hover .cat-icon-wrap {
          background: #fce4ec;
        }
        
        .nav-item-link .nav-link {
          padding: 0 !important;
          color: inherit !important;
          display: flex;
          align-items: center;
        }

        /* Nav Dropdowns */
        .nav-item-link.dropdown {
          padding: 0 !important;
        }
        .nav-item-link.dropdown > a {
          padding: 8px 18px !important;
          border-radius: 50px !important;
        }
        .nav-item-link.dropdown > a:hover {
          color: #e91e63 !important;
          background-color: #fcfcfc;
          text-decoration: none;
        }
        .nav-item-link.dropdown.active > a {
          background-color: #e91e63 !important;
          color: #fff !important;
        }
        .nav-item-link.dropdown.active > a .cat-icon {
          color: #fff !important;
        }
        .nav-item-link.dropdown > a:hover .cat-icon {
          // color: #e91e63 !important;
        }

        /* Dropdown Menus Formatting */
        .dropdown-menu {
          border: none;
          border-radius: 8px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.12);
          padding: 8px 0;
          margin-top: 8px;
        }
        
        .dropdown-submenu-item {
          padding: 10px 20px;
          font-weight: 500;
          font-size: 0.9rem;
          color: #444;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        
        .dropdown-submenu-item:hover, .dropdown-submenu-item:focus {
          background-color: #fce4ec;
          color: #e91e63;
        }
        
        /* Dropdown item caret simulation for nested menus */
        .has-child-menu > a::after {
          content: '\\25B8'; /* Right pointing small triangle */
          font-size: 12px;
          margin-left: auto;
          color: #888;
        }
        .has-child-menu:hover > a::after {
          color: #e91e63;
        }

        /* Dropdown Caret adjustment */
        .dropdown-toggle::after {
          vertical-align: middle;
          margin-left: 0.5em;
        }

        .no-caret.dropdown-toggle::after {
          display: none !important;
        }

        /* Badge Customization */
        .badge-custom {
          font-size: 0.65rem;
          padding: 0.35em 0.55em;
        }

        /* Hiding scrollbar for horizontal mobile scroll */
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        .search-floating { z-index: 1100; width: 90%; }
      `}</style>
    </div>
  );
}

export default NavBar;
