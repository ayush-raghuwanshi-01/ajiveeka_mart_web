import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const imageBase = process.env.REACT_APP_IMAGE_BASE_URL;

const FALLBACK_IMAGES = [
  `${imageBase}/images/no-image-available.png`,
];

const DEFAULT_PAGE_SIZE = 10;

const OdopDemography = () => {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(false);

  const BASE_URL = process.env.REACT_APP_API_URL;
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const hindi = i18n.language?.startsWith("hi");
  const districtLabel = (row) =>
    (hindi && row?.demographyNameHi) || row?.demographyNameEng || "";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE_URL}/mpmart/fetchOdopData`);
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
      setData(list);
    } catch (e) {
      console.error("Failed to load ODOP data", e);
    } finally {
      setLoading(false);
    }
  };

  const getImages = (row, type) => {
    const imgs = [];
    for (let i = 1; i <= 3; i++) {
      const key = `image${i}${type}`;
      if (row[key]) imgs.push(row[key]);
    }
    return imgs.map((img) =>
      img.startsWith("http") ? img : `${BASE_URL}${img}`
    );
  };

  const getRandomFallback = () =>
    FALLBACK_IMAGES[Math.floor(Math.random() * FALLBACK_IMAGES.length)];

  /* SEARCH */
  const filteredData = useMemo(() => {
    return data.filter((d) =>
      (d.demographyNameEng + (d.demographyNameHi || "") + d.odopClusterDpiit + d.odopClusterMofpi)
        ?.toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [data, search]);

  /* SORT */
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const v1 = (a.demographyNameEng || "").toLowerCase();
      const v2 = (b.demographyNameEng || "").toLowerCase();
      return sortOrder === "asc" ? v1.localeCompare(v2) : v2.localeCompare(v1);
    });
  }, [filteredData, sortOrder]);

  /* PAGINATION LOGIC (with ALL) */
  const totalPages = Math.ceil(sortedData.length / DEFAULT_PAGE_SIZE);

  const pageData =
    pageSize === "ALL"
      ? sortedData
      : sortedData.slice(
          (currentPage - 1) * DEFAULT_PAGE_SIZE,
          currentPage * DEFAULT_PAGE_SIZE
        );

  const toggleDistrictSort = () =>
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));

  const openDetailPage = (row) => {
    navigate(`/odop-detail/${encodeURIComponent(row.demographyNameEng)}`, {
      state: { detailData: row },
    });
  };

  return (
    <div className="odop-page-wrapper">
      {/* Hero / Header Section */}
      <div className="odop-hero">
        <div className="odop-hero-content">
          {/* <div className="odop-hero-badge">
            <span className="odop-hero-badge-icon">🏆</span>
            <span>One District, One Product</span>
          </div> */}
          <h1 className="odop-hero-title">{t("ui.odop.title")}</h1>
          <p className="odop-hero-subtitle">
            {t("ui.odop.subtitle")}
          </p>
          {/* Stats row */}
          <div className="odop-hero-stats">
            <div className="odop-hero-stat">
              <span className="odop-hero-stat-num">{data.length}</span>
              <span className="odop-hero-stat-label">{t("ui.odop.districts")}</span>
            </div>
            <div className="odop-hero-stat-divider" />
            <div className="odop-hero-stat">
              <span className="odop-hero-stat-num">52</span>
              <span className="odop-hero-stat-label">{t("ui.odop.products")}</span>
            </div>
            <div className="odop-hero-stat-divider" />
            <div className="odop-hero-stat">
              <span className="odop-hero-stat-num">100+</span>
              <span className="odop-hero-stat-label">{t("ui.odop.artisans")}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search + Sort Bar */}
      <div className="odop-controls-bar">
        <div className="odop-controls-inner">
          <div className="odop-search-box">
            <span className="odop-search-icon">🔍</span>
            <input
              type="search"
              className="odop-search-input"
              placeholder={t("ui.odop.searchDistrict")}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
            {search && (
              <span className="odop-search-results-badge">
                {t("ui.odop.found", { count: filteredData.length })}
              </span>
            )}
          </div>
          <button
            className={`odop-sort-btn ${sortOrder === "desc" ? "odop-sort-btn--desc" : ""}`}
            onClick={toggleDistrictSort}
            title={t("ui.odop.sortOrder")}
          >
            <span className="odop-sort-icon">⇅</span>
            <span>{t("ui.odop.district")}</span>
            <span className="odop-sort-arrow">{sortOrder === "asc" ? "↑" : "↓"}</span>
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="odop-content-wrapper">
        {loading ? (
          <div className="odop-loading">
            <div className="odop-spinner" />
            <p>{t("ui.odop.loadingDistricts")}</p>
          </div>
        ) : pageData.length === 0 ? (
          <div className="odop-empty">
            <span className="odop-empty-icon">🗺️</span>
            <h4>{t("ui.odop.noDistricts")}</h4>
            <p>{t("ui.odop.trySearch")}</p>
          </div>
        ) : (
          <div className="odop-grid">
            {pageData.map((row, i) => {
              const previewImg =
                getImages(row, "Dpiit")[0] ||
                getImages(row, "Mofpi")[0] ||
                getRandomFallback();

              const districtName = districtLabel(row);
              const clusterName = row.odopClusterDpiit || row.odopClusterMofpi || "";

              return (
                <div
                  key={i}
                  className="odop-card"
                  onClick={() => openDetailPage(row)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && openDetailPage(row)}
                  aria-label={`View ODOP details for ${districtName}`}
                >
                  {/* Image */}
                  <div className="odop-card-img-wrapper">
                    <img
                      src={previewImg}
                      alt={districtName}
                      className="odop-card-img"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = getRandomFallback();
                      }}
                    />
                    <div className="odop-card-img-overlay" />
                    <div className="odop-card-badge">ODOP</div>
                  </div>

                  {/* Body */}
                  <div className="odop-card-body">
                    <h6 className="odop-card-district">{districtName}</h6>
                    {clusterName && (
                      <p className="odop-card-cluster">{clusterName}</p>
                    )}
                    <div className="odop-card-cta">
                      <span>{t("ui.viewDetails")}</span>
                      <span className="odop-card-cta-arrow">→</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {sortedData.length > 0 && (
          <div className="odop-pagination-wrapper">
            <p className="odop-pagination-info">
              {t("ui.odop.showingDistricts", {
                shown: pageSize === "ALL"
                  ? sortedData.length
                  : Math.min(currentPage * DEFAULT_PAGE_SIZE, sortedData.length),
                total: sortedData.length,
              })}
            </p>
            <nav aria-label="ODOP pagination">
              <ul className="odop-pagination">
                {/* Prev */}
                <li className={`odop-page-item ${currentPage === 1 || pageSize === "ALL" ? "odop-page-item--disabled" : ""}`}>
                  <button
                    className="odop-page-link odop-page-link--nav"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1 || pageSize === "ALL"}
                    aria-label="Previous page"
                  >
                    ‹
                  </button>
                </li>

                {/* Page Numbers */}
                {[...Array(totalPages)].map((_, i) => (
                  <li
                    key={i}
                    className={`odop-page-item ${currentPage === i + 1 && pageSize !== "ALL" ? "odop-page-item--active" : ""}`}
                  >
                    <button
                      className="odop-page-link"
                      onClick={() => {
                        setPageSize(DEFAULT_PAGE_SIZE);
                        setCurrentPage(i + 1);
                      }}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}

                {/* ALL */}
                <li className={`odop-page-item ${pageSize === "ALL" ? "odop-page-item--active" : ""}`}>
                  <button
                    className="odop-page-link odop-page-link--all"
                    onClick={() => {
                      setPageSize("ALL");
                      setCurrentPage(1);
                    }}
                  >
                    {t("ui.odop.all")}
                  </button>
                </li>

                {/* Next */}
                <li className={`odop-page-item ${currentPage === totalPages || pageSize === "ALL" ? "odop-page-item--disabled" : ""}`}>
                  <button
                    className="odop-page-link odop-page-link--nav"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages || pageSize === "ALL"}
                    aria-label="Next page"
                  >
                    ›
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>

      {/* ── STYLES ── */}
      <style>{`
        /* =========================================
           ODOP PAGE — SCOPED STYLES
        ========================================= */

        /* Page wrapper */
        .odop-page-wrapper {
          min-height: 80vh;
          background: #fdf4f8;
          font-family: "Segoe UI", sans-serif;
        }

        /* ---- Hero ---- */
        .odop-hero {
          background: linear-gradient(135deg, #e91e63 0%, #c2185b 50%, #ad1457 100%);
          padding: 36px 24px 48px;
          text-align: center;
          position: relative;
          overflow: hidden;
        }

        .odop-hero::before {
          content: "";
          position: absolute;
          inset: 0;
          background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
          pointer-events: none;
        }

        .odop-hero::after {
          content: "";
          position: absolute;
          bottom: -2px;
          left: 0;
          right: 0;
          height: 48px;
          background: #fff;
          clip-path: ellipse(55% 100% at 50% 100%);
        }

        .odop-hero-content {
          position: relative;
          z-index: 1;
          max-width: 680px;
          margin: 0 auto;
        }

        .odop-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255,255,255,0.2);
          border: 1px solid rgba(255,255,255,0.35);
          color: #fff;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.5px;
          padding: 6px 16px;
          border-radius: 30px;
          margin-bottom: 18px;
        }

        .odop-hero-badge-icon {
          font-size: 15px;
        }

        .odop-hero-title {
          color: #fff;
          font-size: clamp(22px, 4vw, 36px);
          font-weight: 800;
          letter-spacing: 2px;
          margin-bottom: 12px;
          text-shadow: 0 2px 12px rgba(0,0,0,0.2);
        }

        .odop-hero-subtitle {
          color: rgba(255,255,255,0.88);
          font-size: 15px;
          margin-bottom: 32px;
          line-height: 1.6;
        }

        .odop-hero-stats {
          display: inline-flex;
          align-items: center;
          gap: 0;
          background: rgba(255,255,255,0.15);
          border: 1px solid rgba(255,255,255,0.3);
          border-radius: 50px;
          padding: 10px 28px;
          gap: 20px;
        }

        .odop-hero-stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .odop-hero-stat-num {
          color: #fff;
          font-size: 20px;
          font-weight: 800;
          line-height: 1;
        }

        .odop-hero-stat-label {
          color: rgba(255,255,255,0.75);
          font-size: 11px;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .odop-hero-stat-divider {
          width: 1px;
          height: 32px;
          background: rgba(255,255,255,0.3);
        }

        /* ---- Controls bar ---- */
        .odop-controls-bar {
          background: #fff;
          border-bottom: 1px solid #f3e0ea;
          padding: 16px 24px;
          position: sticky;
          top: 0;
          z-index: 100;
          box-shadow: 0 2px 12px rgba(233,30,99,0.08);
        }

        .odop-controls-inner {
          max-width: 1280px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
        }

        .odop-search-box {
          flex: 1;
          min-width: 240px;
          display: flex;
          align-items: center;
          gap: 10px;
          background: #fdf4f8;
          border: 1.5px solid #f8c1d9;
          border-radius: 50px;
          padding: 10px 18px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .odop-search-box:focus-within {
          border-color: #e91e63;
          box-shadow: 0 0 0 3px rgba(233,30,99,0.12);
          background: #fff;
        }

        .odop-search-icon {
          font-size: 16px;
          flex-shrink: 0;
          color: #e91e63;
        }

        .odop-search-input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 14px;
          color: #333;
        }

        .odop-search-input::placeholder {
          color: #b0b0b0;
        }

        .odop-search-results-badge {
          background: #e91e63;
          color: #fff;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 10px;
          border-radius: 20px;
          white-space: nowrap;
        }

        .odop-sort-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #fff;
          border: 1.5px solid #f8c1d9;
          color: #e91e63;
          font-size: 14px;
          font-weight: 600;
          padding: 10px 20px;
          border-radius: 50px;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }

        .odop-sort-btn:hover, .odop-sort-btn--desc {
          background: #fdf4f8;
          border-color: #e91e63;
          box-shadow: 0 2px 8px rgba(233,30,99,0.15);
        }

        .odop-sort-icon {
          font-size: 16px;
        }

        .odop-sort-arrow {
          font-weight: 700;
        }

        /* ---- Content wrapper ---- */
        .odop-content-wrapper {
          max-width: 1280px;
          margin: 0 auto;
          padding: 32px 24px 48px;
        }

        /* ---- Loading ---- */
        .odop-loading {
          text-align: center;
          padding: 80px 0;
          color: #b0b0b0;
        }

        .odop-spinner {
          width: 44px;
          height: 44px;
          border: 4px solid #f8c1d9;
          border-top-color: #e91e63;
          border-radius: 50%;
          animation: odop-spin 0.8s linear infinite;
          margin: 0 auto 16px;
        }

        @keyframes odop-spin {
          to { transform: rotate(360deg); }
        }

        /* ---- Empty ---- */
        .odop-empty {
          text-align: center;
          padding: 80px 0;
          color: #999;
        }

        .odop-empty-icon {
          font-size: 52px;
          display: block;
          margin-bottom: 16px;
        }

        .odop-empty h4 {
          color: #555;
          margin-bottom: 8px;
        }

        /* ---- Grid ---- */
        .odop-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 22px;
        }

        /* ---- Card ---- */
        .odop-card {
          background: #fff;
          border-radius: 16px;
          overflow: hidden;
          cursor: pointer;
          box-shadow: 0 2px 12px rgba(0,0,0,0.07);
          transition: transform 0.25s ease, box-shadow 0.25s ease;
          display: flex;
          flex-direction: column;
          border: 1px solid #f3e0ea;
          outline: none;
        }

        .odop-card:hover {
          transform: translateY(-7px);
          box-shadow: 0 16px 40px rgba(233,30,99,0.18);
          border-color: #f8c1d9;
        }

        .odop-card:focus-visible {
          box-shadow: 0 0 0 3px rgba(233,30,99,0.4);
        }

        .odop-card-img-wrapper {
          position: relative;
          height: 185px;
          overflow: hidden;
          background: #f5e9f0;
        }

        .odop-card-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.4s ease;
        }

        .odop-card:hover .odop-card-img {
          transform: scale(1.08);
        }

        .odop-card-img-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to bottom,
            transparent 50%,
            rgba(0,0,0,0.25) 100%
          );
          pointer-events: none;
        }

        .odop-card-badge {
          position: absolute;
          top: 10px;
          right: 10px;
          background: linear-gradient(135deg, #e91e63, #c2185b);
          color: #fff;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.8px;
          padding: 3px 9px;
          border-radius: 20px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        }

        .odop-card-body {
          padding: 14px 16px;
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 6px;
        }

        .odop-card-district {
          font-size: 13.5px;
          font-weight: 700;
          color: #1a1a1a;
          margin: 0;
          line-height: 1.4;
        }

        .odop-card-cluster {
          font-size: 12px;
          color: #e91e63;
          font-weight: 500;
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .odop-card-cta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
          font-weight: 600;
          color: #e91e63;
          margin-top: 6px;
          padding-top: 8px;
          border-top: 1px solid #f9e4ef;
        }

        .odop-card-cta-arrow {
          font-size: 14px;
          transition: transform 0.2s;
        }

        .odop-card:hover .odop-card-cta-arrow {
          transform: translateX(4px);
        }

        /* ---- Pagination ---- */
        .odop-pagination-wrapper {
          margin-top: 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .odop-pagination-info {
          font-size: 13px;
          color: #888;
          margin: 0;
        }

        .odop-pagination-info strong {
          color: #e91e63;
        }

        .odop-pagination {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 6px;
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .odop-page-item {}

        .odop-page-link {
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 38px;
          height: 38px;
          padding: 0 12px;
          border: 1.5px solid #f8c1d9;
          border-radius: 10px;
          background: #fff;
          color: #e91e63;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .odop-page-link:hover {
          background: #fdf4f8;
          border-color: #e91e63;
        }

        .odop-page-item--active .odop-page-link {
          background: linear-gradient(135deg, #e91e63, #c2185b);
          color: #fff;
          border-color: #e91e63;
          font-weight: 700;
          box-shadow: 0 4px 12px rgba(233,30,99,0.3);
        }

        .odop-page-item--disabled .odop-page-link {
          opacity: 0.4;
          cursor: not-allowed;
          pointer-events: none;
        }

        .odop-page-link--nav {
          font-size: 20px;
          font-weight: 400;
        }

        .odop-page-link--all {
          font-weight: 700;
          letter-spacing: 0.3px;
        }

        /* ---- Responsive ---- */
        @media (max-width: 1200px) {
          .odop-grid { grid-template-columns: repeat(4, 1fr); }
        }

        @media (max-width: 992px) {
          .odop-grid { grid-template-columns: repeat(3, 1fr); }
          .odop-hero { padding: 44px 20px 40px; }
        }

        @media (max-width: 768px) {
          .odop-grid { grid-template-columns: repeat(2, 1fr); gap: 16px; }
          .odop-hero { padding: 36px 16px 34px; }
          .odop-hero-stats { gap: 12px; padding: 8px 20px; }
          .odop-hero-stat-num { font-size: 18px; }
          .odop-content-wrapper { padding: 24px 16px 40px; }
          .odop-controls-bar { padding: 12px 16px; }
        }

        @media (max-width: 480px) {
          .odop-grid { grid-template-columns: 1fr; }
          .odop-hero-title { letter-spacing: 1px; }
          .odop-hero-stats { flex-wrap: wrap; gap: 10px; }
          .odop-hero-stat-divider { display: none; }
          .odop-controls-inner { flex-direction: column; align-items: stretch; }
          .odop-sort-btn { justify-content: center; }
        }
      `}</style>
    </div>
  );
};

export default OdopDemography;
