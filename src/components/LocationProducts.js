import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import MPOdopMap from "./MPOdopMap";

function LocationProducts() {
  const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "/assets";
  const { t } = useTranslation();

  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    function handleResize() {
      setWindowWidth(window.innerWidth);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;

  return (
    <section
      style={{
        position: "relative",
        width: "100%",
        overflow: "hidden",
        background: "linear-gradient(160deg, #d4e8d0 0%, #b8d9c8 30%, #9ec9b5 60%, #c5dab5 100%)",
        minHeight: isMobile ? "420px" : isTablet ? "480px" : "520px",
        display: "flex",
        alignItems: "stretch",
      }}
    >
      {/* ── Background scenic image overlay ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url("${IMAGE_BASE_URL}/images/map-backgorund.png")`,
          backgroundSize: "cover",
          backgroundPosition: "center bottom",
          backgroundRepeat: "no-repeat",
          opacity: 0.55,
          zIndex: 0,
        }}
      />

      {/* ── Soft white gradient veil (left fade for readability) ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.32) 38%, rgba(255,255,255,0.08) 60%, rgba(255,255,255,0) 100%)",
          zIndex: 1,
        }}
      />

      {/* ── HOT AIR BALLOON – far left ── */}
      <img
        src={`${IMAGE_BASE_URL}/images/balloon.png`}
        alt="Hot Air Balloon"
        style={{
          position: "absolute",
          left: isMobile ? "-30px" : isTablet ? "-20px" : "-43px",
          top: isMobile ? "8%" : "50%",
          width: isMobile ? "90px" : isTablet ? "120px" : "170px",
          zIndex: 2,
          pointerEvents: "none",
          filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.18))",
          animation: "odopBalloonFloat 5s ease-in-out infinite",
        }}
      />

      {/* ── MAIN CONTENT WRAPPER ── */}
      <div
        style={{
          position: "relative",
          zIndex: 3,
          width: "100%",
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          alignItems: "center",
          padding: isMobile ? "32px 20px 24px 20px" : isTablet ? "32px 24px" : "28px 48px 28px 60px",
          gap: isMobile ? "24px" : "0",
        }}
      >
        {/* ── LEFT PANEL – Text & CTA ── */}
        <div
          style={{
            flex: isMobile ? "none" : "0 0 auto",
            width: isMobile ? "100%" : isTablet ? "260px" : "350px",
            display: "flex",
            flexDirection: "column",
            alignItems: isMobile ? "center" : "flex-start",
            textAlign: isMobile ? "center" : "left",
            paddingLeft: isMobile ? 0 : isTablet ? "20px" : "80px",
            zIndex: 3,
          }}
        >
          {/* Badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(255,255,255,0.82)",
              border: "1.5px solid #c8dfc0",
              borderRadius: "20px",
              padding: "5px 14px",
              fontSize: "12px",
              fontWeight: "600",
              color: "#2d6a4f",
              marginBottom: "14px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              backdropFilter: "blur(4px)",
            }}
          >
            
            {t("ui.odop.madhyaPradesh")}
          </div>

          {/* Heading */}
          <h2
            style={{
              fontFamily: "'Segoe UI', 'Poppins', sans-serif",
              fontWeight: "800",
              lineHeight: "1.15",
              margin: "0 0 10px 0",
              fontSize: isMobile ? "28px" : isTablet ? "30px" : "36px",
            }}
          >
            <span style={{ display: "block", color: "#1a3d2b" }}>{t("ui.odop.oneDistrict")}</span>
            <span style={{ display: "block", color: "#c62828" }}>{t("ui.odop.oneProduct")}</span>
          </h2>

          {/* Description */}
          <p
            style={{
              fontSize: isMobile ? "13px" : "14.5px",
              color: "#2d4a38",
              lineHeight: "1.65",
              margin: "0 0 22px 0",
              maxWidth: "240px",
              fontWeight: "450",
            }}
          >
            {t("ui.odop.discover")}
          </p>

        
        </div>

        {/* ── CENTER PANEL – MP Map ── */}
        <div
          style={{
            flex: "1 1 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: 0,
            padding: isMobile ? "0" : isTablet ? "0 12px" : "0 16px",
            height: isMobile ? "300px" : isTablet ? "380px" : "",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "12px",
              overflow: "hidden",
              // boxShadow: "0 8px 32px rgba(0,0,0,0.14)",
            }}
          >
            <MPOdopMap />
          </div>
        </div>

        {/* ── RIGHT PANEL – Decorative basket / pottery image ── */}
        {!isMobile && (
          <div
            style={{
              flex: "0 0 auto",
              width: isTablet ? "140px" : "200px",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              alignSelf: "stretch",
              position: "relative",
            }}
          >
            <img
              src={`${IMAGE_BASE_URL}/images/odop-basket.png`}
              alt="ODOP Products Basket"
              style={{
                width: isTablet ? "160px" : "360px",
                position: "absolute",
                bottom: "-20px",
                right: isTablet ? "-10px" : "-47px",
                filter: "drop-shadow(0 8px 20px rgba(0,0,0,0.22))",
                pointerEvents: "none",
              }}
            />
          </div>
        )}
      </div>

      {/* ── KEYFRAME ANIMATION for balloon ── */}
      <style>{`
        @keyframes odopBalloonFloat {
          0%   { transform: translateY(0px) rotate(-2deg); }
          50%  { transform: translateY(-14px) rotate(2deg); }
          100% { transform: translateY(0px) rotate(-2deg); }
        }

        @media (max-width: 767px) {
          .odop-section-inner {
            flex-direction: column !important;
          }
        }
      `}</style>
    </section>
  );
}

export default LocationProducts;
