import React from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { useNavigate } from "react-router-dom";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;

const UserTypeSelection = ({ onSelect }) => {
  const navigate = useNavigate();

  const handleSelect = (type) => {
    if (type === "buyer") {
      navigate("/signup");
    } else if (type === "seller") {
      navigate("/shgregister");
    }
    if (onSelect) onSelect(type);
  };

  return (
    <div
      className="uts-wrapper"
      style={{ backgroundImage: `url(${IMAGE_URL}/images/Signpubg.png)` }}
    >
      {/* Subtle warm overlay so content remains readable */}
      <div className="uts-bg-overlay" aria-hidden="true" />

      {/* Centered content */}
      <div className="uts-content-panel">
        <div className="uts-heading-block">
          <h2 className="uts-title">Select User Type</h2>
          <div className="uts-title-divider">
            <span className="uts-divider-diamond">◆</span>
          </div>
          <p className="uts-subtitle">Choose how you want to join Aajeevika Mart</p>
        </div>

        <div className="uts-cards-row">
          {/* Buyer Card */}
          <div
            className="uts-card"
            onClick={() => handleSelect("buyer")}
            role="button"
            tabIndex={0}
            aria-label="Continue as Buyer"
            onKeyDown={(e) => e.key === "Enter" && handleSelect("buyer")}
          >
            <div className="uts-card-icon-wrap uts-icon-buyer">
              <span className="uts-card-icon" aria-hidden="true">🛍️</span>
            </div>
            <h5 className="uts-card-title uts-title-buyer">Buyer</h5>
            <p className="uts-card-desc">
              Signup as a customer to explore and shop amazing products.
            </p>
            <button className="uts-card-btn uts-btn-buyer" tabIndex={-1}>
              Continue as Buyer →
            </button>
          </div>

          {/* Seller Card */}
          <div
            className="uts-card"
            onClick={() => handleSelect("seller")}
            role="button"
            tabIndex={0}
            aria-label="Continue as Seller"
            onKeyDown={(e) => e.key === "Enter" && handleSelect("seller")}
          >
            <div className="uts-card-icon-wrap uts-icon-seller">
              <span className="uts-card-icon" aria-hidden="true">💼</span>
            </div>
            <h5 className="uts-card-title uts-title-seller">Seller</h5>
            <p className="uts-card-desc">
              Signup as a seller to list your products and grow your business.
            </p>
            <button className="uts-card-btn uts-btn-seller" tabIndex={-1}>
              Continue as Seller →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserTypeSelection;
