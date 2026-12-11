import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";

const OdopDemographyDetail = () => {
  const { districtName } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const hindi = i18n.language?.startsWith("hi");

  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const BASE_URL = process.env.REACT_APP_API_URL || "";
  const imageBase = process.env.REACT_APP_IMAGE_BASE_URL;
  const RANDOM_FALLBACK_IMAGES = [
    `${imageBase}/images/no-image-available.png`,
  ];

  useEffect(() => {
    if (!districtName) {
      setError("noName");
      setLoading(false);
      return;
    }

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const decodedName = decodeURIComponent(districtName);
        const res = await fetch(
          `${BASE_URL}/mpmart/fetchOdopData/district?district=${encodeURIComponent(decodedName)}`
        );
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        setRow(data.data);
      } catch (e) {
        setError("loadFailed");
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [districtName, BASE_URL]);

  // Get images helper
  const getImages = (type) => {
    if (!row) return [];
    const imgs = [];
    for (let i = 1; i <= 3; i++) {
      const key = `image${i}${type}`;
      if (row[key]) imgs.push(row[key]);
    }
    const mapped = imgs
      .filter(Boolean)
      .map((img) => (img.startsWith("http") ? img : `${BASE_URL}${img}`));
    if (!mapped.length) {
      return [RANDOM_FALLBACK_IMAGES[Math.floor(Math.random() * RANDOM_FALLBACK_IMAGES.length)]];
    }
    return mapped;
  };

  const dpiitImages = getImages("Dpiit");
  const mofpiImages = getImages("Mofpi");

  // ── Image Slider ──────────────────────────────────────────────
  const ImageSlider = ({ images, accentColor }) => {
    const [current, setCurrent] = useState(0);
    const length = images.length;

    const next = () => setCurrent((c) => (c === length - 1 ? 0 : c + 1));
    const prev = () => setCurrent((c) => (c === 0 ? length - 1 : c - 1));

    if (!length) return <p className="text-muted small">{t("ui.odop.noImages")}</p>;

    return (
      <div className="odop-slider">
        {/* Images */}
        {images.map((img, idx) => (
          <img
            key={idx}
            src={img}
            alt={`slide-${idx}`}
            draggable={false}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = RANDOM_FALLBACK_IMAGES[0];
            }}
            className={`odop-slider-img${idx === current ? " odop-slider-img--active" : ""}`}
          />
        ))}

        {/* Gradient overlay bottom */}
        <div className="odop-slider-grad" />

        {/* Arrows */}
        {length > 1 && (
          <>
            <button className="odop-slider-btn odop-slider-btn--prev" onClick={prev} aria-label="Previous">
              ‹
            </button>
            <button className="odop-slider-btn odop-slider-btn--next" onClick={next} aria-label="Next">
              ›
            </button>
          </>
        )}

        {/* Dots */}
        {length > 1 && (
          <div className="odop-slider-dots">
            {images.map((_, idx) => (
              <button
                key={idx}
                className={`odop-slider-dot${idx === current ? " odop-slider-dot--active" : ""}`}
                onClick={() => setCurrent(idx)}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        )}

        {/* Counter */}
        {length > 1 && (
          <div className="odop-slider-counter">{current + 1} / {length}</div>
        )}
      </div>
    );
  };

  // ── Loading ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="odop-detail-loading">
        <div className="odop-detail-spinner" />
        <p>{t("ui.odop.loadingDetails")}</p>
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────
  if (error || !row) {
    return (
      <div className="odop-detail-error">
        <span className="odop-detail-error-icon">⚠️</span>
        <h4>{error === "noName" ? t("ui.odop.noName") : error === "loadFailed" ? t("ui.odop.loadFailed") : t("ui.odop.noDetail")}</h4>
        <button className="odop-back-btn" onClick={() => navigate(-1)}>
          ← {t("ui.odop.goBack")}
        </button>
      </div>
    );
  }

  return (
    <div className="odop-detail-page">

      {/* ── Breadcrumb / Back ── */}
      <div className="odop-detail-topbar">
        <div className="odop-detail-topbar-inner">
          <button className="odop-back-btn" onClick={() => navigate(-1)}>
            ← {t("ui.odop.backToOdop")}
          </button>
          <div className="odop-breadcrumb">
            <span>ODOP</span>
            <span className="odop-breadcrumb-sep">›</span>
            <span className="odop-breadcrumb-current">{(hindi && row.demographyNameHi) || row.demographyNameEng}</span>
          </div>
        </div>
      </div>

      {/* ── Hero Banner ── */}
      <div className="odop-detail-hero">
        <div className="odop-detail-hero-content">
          <div className="odop-detail-hero-chip">
            <span>📍</span> {t("ui.odop.mpOdop")}
          </div>
          <h1 className="odop-detail-hero-title">{(hindi && row.demographyNameHi) || row.demographyNameEng}</h1>
          <p className="odop-detail-hero-sub">
            {t("ui.odop.exploreDistrict")}
          </p>

          {/* Product name pills */}
          <div className="odop-detail-hero-pills">
            {row.odopClusterDpiit && (
              <span className="odop-detail-pill odop-detail-pill--dpiit">
                🌿 {row.odopClusterDpiit}
              </span>
            )}
            {row.odopClusterMofpi && (
              <span className="odop-detail-pill odop-detail-pill--mofpi">
                🏺 {row.odopClusterMofpi}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Product Cards ── */}
      <div className="odop-detail-body">

        <div className="odop-detail-section-header">
          <div className="odop-detail-section-line" />
          <h2 className="odop-detail-section-title">{t("ui.odop.districtProducts")}</h2>
          <div className="odop-detail-section-line" />
        </div>

        <div className="odop-detail-grid">

          {/* ── Card 1: DPIIT ── */}
          <div className="odop-product-card">
            <div className="odop-product-card-header odop-product-card-header--1">
              <div className="odop-product-card-label">
                <span className="odop-product-card-num">01</span>
                <span className="odop-product-card-tag">{t("ui.odop.dpiitProduct")}</span>
              </div>
              <span className="odop-product-card-icon">🌿</span>
            </div>

            <div className="odop-product-card-body">
              <h3 className="odop-product-card-name">
                {row.odopClusterDpiit || "—"}
              </h3>
              <div className="odop-product-card-meta">
                <span className="odop-product-meta-label">{t("ui.odop.district")}</span>
                <span className="odop-product-meta-value">{(hindi && row.demographyNameHi) || row.demographyNameEng}</span>
              </div>
              {row.descriptionDpiit && row.descriptionDpiit !== "No description available." ? (
                <p className="odop-product-card-desc">{row.descriptionDpiit}</p>
              ) : (
                <p className="odop-product-card-desc odop-product-card-desc--empty">
                  <span>ℹ️</span> {t("ui.odop.noDescription")}
                </p>
              )}
            </div>

            <div className="odop-product-card-slider">
              <ImageSlider images={dpiitImages} accentColor="#e91e63" />
            </div>
          </div>

          {/* ── Card 2: MOFPI ── */}
          <div className="odop-product-card">
            <div className="odop-product-card-header odop-product-card-header--2">
              <div className="odop-product-card-label">
                <span className="odop-product-card-num">02</span>
                <span className="odop-product-card-tag">{t("ui.odop.mofpiProduct")}</span>
              </div>
              <span className="odop-product-card-icon">🏺</span>
            </div>

            <div className="odop-product-card-body">
              <h3 className="odop-product-card-name">
                {row.odopClusterMofpi || "—"}
              </h3>
              <div className="odop-product-card-meta">
                <span className="odop-product-meta-label">{t("ui.odop.district")}</span>
                <span className="odop-product-meta-value">{(hindi && row.demographyNameHi) || row.demographyNameEng}</span>
              </div>
              {row.descriptionMofpi && row.descriptionMofpi !== "No description available." ? (
                <p className="odop-product-card-desc">{row.descriptionMofpi}</p>
              ) : (
                <p className="odop-product-card-desc odop-product-card-desc--empty">
                  <span>ℹ️</span> {t("ui.odop.noDescription")}
                </p>
              )}
            </div>

            <div className="odop-product-card-slider">
              <ImageSlider images={mofpiImages} accentColor="#c2185b" />
            </div>
          </div>

        </div>
      </div>

      {/* ── STYLES ── */}
      <style>{`

        /* ============================================
           ODOP DETAIL PAGE — SCOPED STYLES
        ============================================ */

        .odop-detail-page {
          min-height: 80vh;
          background: #fdf4f8;
          font-family: "Segoe UI", sans-serif;
        }

        /* ---- Loading ---- */
        .odop-detail-loading {
          min-height: 60vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          color: #999;
          font-size: 15px;
          background: #fdf4f8;
        }

        .odop-detail-spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #f8c1d9;
          border-top-color: #e91e63;
          border-radius: 50%;
          animation: odopSpin 0.8s linear infinite;
        }

        @keyframes odopSpin { to { transform: rotate(360deg); } }

        /* ---- Error ---- */
        .odop-detail-error {
          min-height: 60vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          text-align: center;
          background: #fdf4f8;
          padding: 40px 20px;
        }

        .odop-detail-error-icon { font-size: 52px; }
        .odop-detail-error h4 { color: #555; margin: 0; }

        /* ---- Topbar ---- */
        .odop-detail-topbar {
          background: #fff;
          border-bottom: 1px solid #f3e0ea;
          padding: 12px 24px;
          box-shadow: 0 1px 8px rgba(233,30,99,0.07);
        }

        .odop-detail-topbar-inner {
          max-width: 1100px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
        }

        .odop-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #fff;
          border: 1.5px solid #f8c1d9;
          color: #e91e63;
          font-size: 13.5px;
          font-weight: 600;
          padding: 8px 18px;
          border-radius: 50px;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }

        .odop-back-btn:hover {
          background: #fdf4f8;
          border-color: #e91e63;
          box-shadow: 0 2px 10px rgba(233,30,99,0.15);
        }

        .odop-breadcrumb {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: #aaa;
        }

        .odop-breadcrumb-sep { color: #ccc; }

        .odop-breadcrumb-current {
          color: #e91e63;
          font-weight: 600;
        }

        /* ---- Hero ---- */
        .odop-detail-hero {
          background: linear-gradient(135deg, #e91e63 0%, #c2185b 55%, #ad1457 100%);
          padding: 52px 24px 64px;
          text-align: center;
          position: relative;
          overflow: hidden;
        }

        .odop-detail-hero::before {
          content: "";
          position: absolute;
          inset: 0;
          background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
          pointer-events: none;
        }

        .odop-detail-hero::after {
          content: "";
          position: absolute;
          bottom: -2px;
          left: 0;
          right: 0;
          height: 52px;
          background: #fdf4f8;
          clip-path: ellipse(55% 100% at 50% 100%);
        }

        .odop-detail-hero-content {
          position: relative;
          z-index: 1;
          max-width: 720px;
          margin: 0 auto;
        }

        .odop-detail-hero-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255,255,255,0.2);
          border: 1px solid rgba(255,255,255,0.35);
          color: #fff;
          font-size: 12.5px;
          font-weight: 600;
          letter-spacing: 0.3px;
          padding: 5px 16px;
          border-radius: 30px;
          margin-bottom: 16px;
        }

        .odop-detail-hero-title {
          color: #fff;
          font-size: clamp(26px, 5vw, 44px);
          font-weight: 800;
          letter-spacing: 1px;
          margin-bottom: 12px;
          text-shadow: 0 2px 14px rgba(0,0,0,0.2);
        }

        .odop-detail-hero-sub {
          color: rgba(255,255,255,0.82);
          font-size: 15px;
          line-height: 1.6;
          margin-bottom: 24px;
        }

        .odop-detail-hero-pills {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .odop-detail-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 600;
          padding: 7px 18px;
          border-radius: 30px;
          letter-spacing: 0.2px;
        }

        .odop-detail-pill--dpiit {
          background: rgba(255,255,255,0.22);
          border: 1px solid rgba(255,255,255,0.4);
          color: #fff;
        }

        .odop-detail-pill--mofpi {
          background: rgba(255,255,255,0.12);
          border: 1px solid rgba(255,255,255,0.28);
          color: rgba(255,255,255,0.88);
        }

        /* ---- Body ---- */
        .odop-detail-body {
          max-width: 1100px;
          margin: 0 auto;
          padding: 40px 24px 60px;
        }

        /* Section header */
        .odop-detail-section-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 32px;
        }

        .odop-detail-section-line {
          flex: 1;
          height: 1px;
          background: linear-gradient(to right, transparent, #f8c1d9, transparent);
        }

        .odop-detail-section-title {
          font-size: 16px;
          font-weight: 700;
          color: #e91e63;
          letter-spacing: 1px;
          text-transform: uppercase;
          white-space: nowrap;
          margin: 0;
        }

        /* Grid */
        .odop-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 28px;
        }

        /* ---- Product Card ---- */
        .odop-product-card {
          background: #fff;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 4px 24px rgba(0,0,0,0.07);
          border: 1px solid #f3e0ea;
          display: flex;
          flex-direction: column;
          transition: box-shadow 0.25s ease, transform 0.25s ease;
        }

        .odop-product-card:hover {
          box-shadow: 0 12px 40px rgba(233,30,99,0.14);
          transform: translateY(-3px);
        }

        /* Card header accent */
        .odop-product-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 22px;
        }

        .odop-product-card-header--1 {
          background: linear-gradient(135deg, #e91e63, #c2185b);
        }

        .odop-product-card-header--2 {
          background: linear-gradient(135deg, #c2185b, #880e4f);
        }

        .odop-product-card-label {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .odop-product-card-num {
          font-size: 28px;
          font-weight: 800;
          color: rgba(255,255,255,0.35);
          line-height: 1;
        }

        .odop-product-card-tag {
          font-size: 12px;
          font-weight: 700;
          color: rgba(255,255,255,0.9);
          letter-spacing: 0.8px;
          text-transform: uppercase;
          background: rgba(255,255,255,0.18);
          padding: 3px 10px;
          border-radius: 20px;
        }

        .odop-product-card-icon {
          font-size: 26px;
        }

        /* Card body */
        .odop-product-card-body {
          padding: 22px 22px 16px;
          border-bottom: 1px solid #f9eaf2;
        }

        .odop-product-card-name {
          font-size: 20px;
          font-weight: 700;
          color: #1a1a1a;
          margin-bottom: 12px;
          line-height: 1.3;
        }

        .odop-product-card-meta {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #fdf4f8;
          border: 1px solid #f8c1d9;
          border-radius: 30px;
          padding: 4px 14px;
          margin-bottom: 16px;
        }

        .odop-product-meta-label {
          font-size: 11px;
          font-weight: 700;
          color: #e91e63;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .odop-product-meta-value {
          font-size: 12px;
          font-weight: 600;
          color: #555;
        }

        .odop-product-card-desc {
          font-size: 14px;
          color: #666;
          line-height: 1.7;
          margin: 0;
        }

        .odop-product-card-desc--empty {
          color: #bbb;
          font-style: italic;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        /* Slider wrapper inside card */
        .odop-product-card-slider {
          flex: 1;
        }

        /* ============================================
           IMAGE SLIDER
        ============================================ */

        .odop-slider {
          position: relative;
          width: 100%;
          height: 320px;
          overflow: hidden;
          background: #f5e9f0;
        }

        .odop-slider-img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0;
          transition: opacity 0.5s ease-in-out;
          user-select: none;
          pointer-events: none;
        }

        .odop-slider-img--active {
          opacity: 1;
          pointer-events: auto;
        }

        .odop-slider-grad {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 80px;
          background: linear-gradient(to top, rgba(0,0,0,0.35), transparent);
          pointer-events: none;
        }

        .odop-slider-btn {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          background: rgba(255,255,255,0.88);
          border: none;
          border-radius: 50%;
          width: 38px;
          height: 38px;
          font-size: 22px;
          line-height: 1;
          color: #e91e63;
          cursor: pointer;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 10px rgba(0,0,0,0.18);
          transition: background 0.2s, transform 0.2s;
          outline: none;
        }

        .odop-slider-btn:hover {
          background: #fff;
          transform: translateY(-50%) scale(1.1);
        }

        .odop-slider-btn--prev { left: 12px; }
        .odop-slider-btn--next { right: 12px; }

        .odop-slider-dots {
          position: absolute;
          bottom: 12px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 7px;
          z-index: 2;
        }

        .odop-slider-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          border: none;
          background: rgba(255,255,255,0.5);
          cursor: pointer;
          padding: 0;
          transition: background 0.2s, transform 0.2s;
        }

        .odop-slider-dot--active {
          background: #fff;
          transform: scale(1.25);
        }

        .odop-slider-counter {
          position: absolute;
          top: 12px;
          right: 14px;
          background: rgba(0,0,0,0.45);
          color: #fff;
          font-size: 11px;
          font-weight: 600;
          padding: 3px 10px;
          border-radius: 20px;
          z-index: 2;
          letter-spacing: 0.3px;
        }

        /* ============================================
           RESPONSIVE
        ============================================ */

        @media (max-width: 900px) {
          .odop-detail-grid { grid-template-columns: 1fr; }
          .odop-detail-hero { padding: 44px 20px 56px; }
          .odop-detail-body { padding: 32px 20px 50px; }
          .odop-slider { height: 280px; }
        }

        @media (max-width: 600px) {
          .odop-detail-hero { padding: 36px 16px 48px; }
          .odop-detail-hero-title { letter-spacing: 0; }
          .odop-detail-body { padding: 24px 16px 44px; }
          .odop-detail-topbar { padding: 10px 16px; }
          .odop-breadcrumb { display: none; }
          .odop-product-card-name { font-size: 17px; }
          .odop-slider { height: 240px; }
          .odop-detail-section-header { margin-bottom: 22px; }
        }

      `}</style>
    </div>
  );
};

export default OdopDemographyDetail;
