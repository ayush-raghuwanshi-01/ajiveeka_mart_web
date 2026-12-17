import React, { useEffect, useState, useRef } from "react";
import ReactDOM from "react-dom";
import { MapContainer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Modal } from "react-bootstrap";
import { useTranslation } from "react-i18next";

// FIXED MAP COLORS
const FIXED_PALETTE = [
  "#27AE60", "#E67E22", "#2980B9", "#8E44AD",
  "#D81B60", "#FBC02D", "#C0392B", "#00897B",
  "#EF6C00", "#00ACC1", "#6A1B9A", "#B71C1C"
];

const BASE_URL = process.env.REACT_APP_API_URL;
const IMAGE_BASE = process.env.REACT_APP_IMAGE_BASE_URL;

const FALLBACK_IMAGES = [
  `${IMAGE_BASE}/images/products/Product1.jpg`,
  `${IMAGE_BASE}/images/products/Product2.jpg`,
  `${IMAGE_BASE}/images/products/Product3.jpg`,
  `${IMAGE_BASE}/images/products/Product4.jpg`,
];

const getValidImage = (imagePath) => {
  if (!imagePath || imagePath === "" || imagePath === null) {
    return FALLBACK_IMAGES[Math.floor(Math.random() * FALLBACK_IMAGES.length)];
  }
  return `${BASE_URL}${imagePath}`;
};

export default function MPOdopMap() {
  const [geoData, setGeoData]         = useState(null);
  const [districtData, setDistrictData] = useState(null);
  const [showModal, setShowModal]     = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null); // index into allImages[]
  const [allImages, setAllImages]     = useState([]);       // flat array for navigation
  const geoJsonRef = useRef(null);
  const { t, i18n } = useTranslation();
  const hindi = i18n.language?.startsWith("hi");

  useEffect(() => {
    async function loadData() {
      try {
        const mpData = await import("../assets/mpGeo.json").then(m => m.default);
        const res = await fetch(`${BASE_URL}/mpmart/fetchOdopData`);
        const raw = await res.json();
        const apiData = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
        let colorIndex = 0;
        const updated = mpData.features.map((f) => {
          const name = f.properties?.dist_nm_e?.trim();
          const match = apiData.find(d => d.demographyNameEng?.trim() === name);
          f.properties.odop_product  = match?.odopClusterDpiit || "";
          f.properties.dist_nm_h     = match?.demographyNameHi || "";
          f.properties.fixed_color   = FIXED_PALETTE[colorIndex];
          colorIndex = (colorIndex + 1) % FIXED_PALETTE.length;
          return f;
        });
        setGeoData({ ...mpData, features: updated });
      } catch (err) {}
    }
    loadData();
  }, []);

  function style(feature) {
    return {
      fillColor: feature.properties?.fixed_color,
      weight: 1,
      color: "#222",
      opacity: 1,
      fillOpacity: 0.85,
    };
  }

  async function openModal(name) {
    try {
      setShowModal(true);
      setDistrictData(null);
      const res = await fetch(`${BASE_URL}/mpmart/fetchOdopData/district?district=${name}`);
      const response = await res.json();
      const d = response.data;
      setDistrictData(d);
      // Build flat image list for lightbox navigation
      if (d) {
        const imgs = [
          d.image1Dpiit, d.image2Dpiit, d.image3Dpiit,
          d.image1Mofpi, d.image2Mofpi, d.image3Mofpi,
        ].map(getValidImage);
        setAllImages(imgs);
      }
    } catch (err) {
      alert(t("ui.odop.loadFailed"));
    }
  }

  function onImageClick(index) {
    setLightboxIndex(index);
  }

  function closeLightbox() {
    setLightboxIndex(null);
  }

  function prevImage() {
    setLightboxIndex((i) => (i - 1 + allImages.length) % allImages.length);
  }

  function nextImage() {
    setLightboxIndex((i) => (i + 1) % allImages.length);
  }

  function onEachFeature(feature, layer) {
    const englishName = feature.properties?.dist_nm_e;
    const name = hindi
      ? (feature.properties?.dist_nm_h || englishName)
      : englishName;
    const product = feature.properties?.odop_product || t("ui.odop.comingSoon");

    layer.bindTooltip(name, {
      permanent: true,
      direction: "center",
      className: "district-label",
      opacity: 0.9,
    });

    layer.bindPopup(`<b>${name}</b><br/>${product}`, { closeButton: false });

    layer.on({
      click: () => openModal(englishName),
      mouseover: (e) => {
        e.target.setStyle({ weight: 3, color: "#000", fillOpacity: 1 });
        e.target.openPopup();
      },
      mouseout: (e) => {
        geoJsonRef.current.resetStyle(e.target);
        e.target.closePopup();
      },
    });
  }

  useEffect(() => {
    if (!geoData) return;
    const layer = geoJsonRef.current;
    if (!layer || !layer._map) return;
    const bounds = layer.getBounds();
    if (bounds.isValid()) layer._map.fitBounds(bounds);
  }, [geoData]);

  // ── helper: render one product section ──────────────────────────────────
  function ProductSection({ label, name, desc, imgIndexStart }) {
    return (
      <div className="odop-product-section">
        <div className="odop-product-header">
          <span className="odop-product-badge">{label}</span>
          <span className="odop-product-name">{name || "—"}</span>
        </div>
        {desc && <p className="odop-product-desc">{desc}</p>}
        <div className="odop-thumb-grid">
          {[0, 1, 2].map((offset) => {
            const idx = imgIndexStart + offset;
            return (
              <div
                key={offset}
                className="odop-thumb-wrap"
                onClick={() => onImageClick(idx)}
                role="button"
                aria-label={`View image ${offset + 1}`}
              >
                <img
                  src={allImages[idx]}
                  alt={`${name} ${offset + 1}`}
                  className="odop-thumb"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = FALLBACK_IMAGES[Math.floor(Math.random() * FALLBACK_IMAGES.length)];
                  }}
                />
                <div className="odop-thumb-overlay">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    <line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* ── Leaflet Map ─────────────────────────────────────────────────── */}
      <MapContainer
        center={[23.5, 78.5]}
        zoom={5}
        minZoom={5}
        maxZoom={7}
        scrollWheelZoom={false}
        dragging={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        keyboard={false}
        style={{ height: "600px", width: "100%" }}
        attributionControl={false}
      >
        {geoData && (
          <GeoJSON
            key={i18n.language}
            data={geoData}
            style={style}
            onEachFeature={onEachFeature}
            ref={geoJsonRef}
          />
        )}
      </MapContainer>

      {/* ── District Detail Modal ────────────────────────────────────────── */}
      <Modal
        show={showModal}
        onHide={() => { setShowModal(false); setDistrictData(null); }}
        size="lg"
        centered
        dialogClassName="odop-modal"
      >
        {/* Custom Header */}
        <div className="odop-modal-header">
          <div className="odop-modal-title-wrap">
            <div className="odop-modal-pin">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e91e63" strokeWidth="2.5">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                <circle cx="12" cy="9" r="2.5"/>
              </svg>
            </div>
            <h5 className="odop-modal-title">
              {districtData
                ? ((hindi && districtData.demographyNameHi) || districtData.demographyNameEng)
                : t("ui.odop.loading")}
            </h5>
            {districtData && (
              <span className="odop-modal-subtitle">{t("ui.odop.madhyaPradesh")}</span>
            )}
          </div>
          <button
            className="odop-modal-close"
            onClick={() => { setShowModal(false); setDistrictData(null); }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="odop-modal-body">
          {districtData ? (
            <>
              <ProductSection
                label={t("ui.odop.product1")}
                name={districtData.odopClusterDpiit}
                desc={districtData.descriptionDpiit}
                imgIndexStart={0}
              />
              <div className="odop-section-divider" />
              <ProductSection
                label={t("ui.odop.product2")}
                name={districtData.odopClusterMofpi}
                desc={districtData.descriptionMofpi}
                imgIndexStart={3}
              />
            </>
          ) : (
            <div className="odop-loading">
              <div className="odop-spinner" />
              <span>{t("ui.odop.loadingData")}</span>
            </div>
          )}
        </div>
      </Modal>

      {/* ── Lightbox (Portal → renders outside Modal's stacking context) ── */}
      {lightboxIndex !== null && ReactDOM.createPortal(
        <div className="odop-lightbox-overlay" onClick={closeLightbox}>
          {/* Close */}
          <button
            className="odop-lb-btn odop-lb-close"
            onClick={closeLightbox}
            aria-label="Close"
          >
            ✕
          </button>

          {/* Prev */}
          <button
            className="odop-lb-btn odop-lb-prev"
            onClick={(e) => { e.stopPropagation(); prevImage(); }}
            aria-label="Previous image"
          >
            ‹
          </button>

          {/* Image */}
          <div className="odop-lb-img-wrap" onClick={(e) => e.stopPropagation()}>
            <img
              src={allImages[lightboxIndex]}
              alt="Enlarged"
              className="odop-lb-img"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = FALLBACK_IMAGES[Math.floor(Math.random() * FALLBACK_IMAGES.length)];
              }}
            />
            <div className="odop-lb-counter">
              {lightboxIndex + 1} / {allImages.length}
            </div>
          </div>

          {/* Next */}
          <button
            className="odop-lb-btn odop-lb-next"
            onClick={(e) => { e.stopPropagation(); nextImage(); }}
            aria-label="Next image"
          >
            ›
          </button>
        </div>,
        document.body
      )}

      {/* ── Styles ──────────────────────────────────────────────────────── */}
      <style>{`
        /* ── District Modal ── */
        .odop-modal .modal-content {
          border: none;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 20px 60px rgba(0,0,0,0.18);
        }

        .odop-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 24px 16px;
          background: linear-gradient(135deg, #fff0f5 0%, #fce4ec 100%);
          border-bottom: 1px solid #f8bbd0;
        }

        .odop-modal-title-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .odop-modal-pin {
          width: 32px;
          height: 32px;
          background: #fff;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(233,30,99,0.2);
          flex-shrink: 0;
        }

        .odop-modal-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: #1a1a1a;
          margin: 0;
        }

        .odop-modal-subtitle {
          font-size: 0.75rem;
          color: #e91e63;
          background: #fce4ec;
          border: 1px solid #f48fb1;
          border-radius: 20px;
          padding: 2px 10px;
          font-weight: 600;
        }

        .odop-modal-close {
          width: 32px;
          height: 32px;
          border: none;
          border-radius: 50%;
          background: #fff;
          color: #555;
          font-size: 1rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 6px rgba(0,0,0,0.12);
          transition: all 0.2s;
          flex-shrink: 0;
        }
        .odop-modal-close:hover {
          background: #e91e63;
          color: #fff;
        }

        .odop-modal-body {
          padding: 20px 24px 24px;
          max-height: 70vh;
          overflow-y: auto;
          background: #fff;
        }

        /* ── Product Section ── */
        .odop-product-section {
          padding: 4px 0 8px;
        }

        .odop-product-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 8px;
        }

        .odop-product-badge {
          background: linear-gradient(135deg, #e91e63, #c2185b);
          color: #fff;
          font-size: 0.72rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 20px;
          white-space: nowrap;
          letter-spacing: 0.3px;
        }

        .odop-product-name {
          font-size: 1rem;
          font-weight: 600;
          color: #1a1a1a;
        }

        .odop-product-desc {
          font-size: 0.85rem;
          color: #666;
          margin: 0 0 12px;
          line-height: 1.5;
        }

        /* ── Thumbnail Grid ── */
        .odop-thumb-grid {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .odop-thumb-wrap {
          position: relative;
          width: 110px;
          height: 90px;
          border-radius: 10px;
          overflow: hidden;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .odop-thumb-wrap:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(233,30,99,0.2);
        }

        .odop-thumb {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .odop-thumb-overlay {
          position: absolute;
          inset: 0;
          background: rgba(233,30,99,0.0);
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transition: all 0.2s;
        }
        .odop-thumb-wrap:hover .odop-thumb-overlay {
          background: rgba(233,30,99,0.45);
          opacity: 1;
        }

        .odop-section-divider {
          height: 1px;
          background: linear-gradient(90deg, transparent, #f8bbd0, transparent);
          margin: 16px 0;
        }

        /* ── Loading State ── */
        .odop-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          gap: 14px;
          color: #888;
          font-size: 0.9rem;
        }
        .odop-spinner {
          width: 36px;
          height: 36px;
          border: 3px solid #f8bbd0;
          border-top-color: #e91e63;
          border-radius: 50%;
          animation: odopSpin 0.8s linear infinite;
        }
        @keyframes odopSpin { to { transform: rotate(360deg); } }

        /* ── Lightbox ── */
        .odop-lightbox-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.92);
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .odop-lb-img-wrap {
          position: relative;
          max-width: 85vw;
          max-height: 85vh;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .odop-lb-img {
          max-width: 85vw;
          max-height: 80vh;
          object-fit: contain;
          border-radius: 8px;
          display: block;
          box-shadow: 0 0 60px rgba(0,0,0,0.6);
        }

        .odop-lb-counter {
          margin-top: 12px;
          color: rgba(255,255,255,0.7);
          font-size: 0.85rem;
          letter-spacing: 1px;
        }

        /* Nav + Close buttons */
        .odop-lb-btn {
          position: fixed;
          background: rgba(255, 255, 255, 0.15);
          border: 2px solid rgba(255,255,255,0.5);
          color: #fff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
          z-index: 10000;
          backdrop-filter: blur(4px);
        }
        .odop-lb-btn:hover {
          background: #e91e63;
          border-color: #e91e63;
          transform: scale(1.1);
        }

        .odop-lb-close {
          top: 20px;
          right: 20px;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          font-size: 1.2rem;
          font-weight: 700;
        }

        .odop-lb-prev {
          left: 20px;
          top: 50%;
          transform: translateY(-50%);
          width: 52px;
          height: 52px;
          border-radius: 50%;
          font-size: 2rem;
          line-height: 1;
        }
        .odop-lb-prev:hover {
          transform: translateY(-50%) scale(1.1);
        }

        .odop-lb-next {
          right: 20px;
          top: 50%;
          transform: translateY(-50%);
          width: 52px;
          height: 52px;
          border-radius: 50%;
          font-size: 2rem;
          line-height: 1;
        }
        .odop-lb-next:hover {
          transform: translateY(-50%) scale(1.1);
        }

        @media (max-width: 576px) {
          .odop-lb-prev { left: 8px; }
          .odop-lb-next { right: 8px; }
          .odop-lb-close { top: 10px; right: 10px; }
          .odop-lb-img { max-width: 95vw; }
          .odop-thumb-wrap { width: 90px; height: 75px; }
        }
      `}</style>
    </div>
  );
}
