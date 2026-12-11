import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;

function Footer() {
  const { t } = useTranslation();
  return (
    <>
      {/* ===== Support Section ===== */}
      <div className="support-section">
        <Row>
          <Col md={7} className="offset-1">
            <h5 className="fw-bold" style={{ color: "#ffffff" }}>
              {t("ui.needSupport")}
            </h5>
            <p style={{ color: "#ffffff" }}>{t("ui.reachOut")}</p>
          </Col>
          <Col md={3} className="offset-1">
            <Link to="/contactus" className="btn">
              {t("ui.getInTouch")} <i className="fas fa-arrow-up-right-from-square"></i>
            </Link>
          </Col>
        </Row>
      </div>

      {/* ===== Footer Main Section ===== */}
      <footer className="footer">
        <div className="px-2">
          <Row>
            {/* Left Section: Logo & Last Updated */}
            <Col md={2} className="text-left text-md-start offset-1">
              <div
                className="d-inline-flex align-items-center px-3 py-2 rounded-pill"
                style={{ backgroundColor: "#ffffff" }}
              >
                <Link className="navbar-brand d-flex align-items-center" to="/">
                  <img src={`${IMAGE_URL}/images/AAJEEVIKALOGO.png`} alt="logo" width="60" />
                  <div className="ms-2">
                    <span className="sub-logo-title" style={{ color: "#000", fontSize: "14px" }}>
                      Madhya Pradesh
                    </span>
                    <div className="logo-text" style={{ color: "#000", fontSize: "12px" }}>
                      Aajivika Mart
                    </div>
                  </div>
                </Link>
              </div>
            </Col>

            {/* Center Section: Navigation Links */}
            <Col md={6} className="text-center my-4 my-md-0">
              <nav style={{ color: "#ffffff" }}>
                <Link to="/">{t("common.home")}</Link> |{" "}
                <Link to="/aboutus">{t("common.about")}</Link> |{" "}
                <a href="https://diary.mp.gov.in/" target="_blank" rel="noreferrer">
                  {t("ui.dailyCalendar", { year: new Date().getFullYear() })}
                </a>{" "}
              </nav>
              <div className="social-icons mt-3">
                <a href="#">
                  <i className="fab fa-facebook-f"></i>
                </a>
                <a href="#">
                  <i className="fab fa-instagram"></i>
                </a>
                <a href="#">
                  <i className="fab fa-twitter"></i>
                </a>
                <a href="#">
                  <i className="fab fa-youtube"></i>
                </a>
              </div>
            </Col>

            {/* Right Section: Contact Info */}
            <Col md={3}>
              <h6 className="fw-bold" style={{ color: "#ffffff" }}>
                {t("ui.contactUs")}
              </h6>
              <p
                style={{
                  color: "#ffffff",
                  fontSize: "14px",
                  textAlign: "justify",
                }}
              >
                Vikas Bhawannear Central bank, <br />Arera Hills, Bhopal, Madhya Pradesh 462027
              </p>
            </Col>
          </Row>
        </div>
      </footer>

      {/* ===== Bottom Footer ===== */}
      <div className="footer-bottom">
        <Row>
          <Col md={6}>
            <a
              href="https://mpsedc.mp.gov.in/"
              target="_blank"
              rel="noreferrer"
              style={{ color: "#ffffff" }}
              className="fw-bold"
            >
              {t("ui.designedBy")}
            </a>
          </Col>
          <Col md={6}>
            <Link
              to="/termandcondition"
              className="fw-bold"
              style={{ color: "#ffffff", textDecoration: "none" }}
            >
              {t("ui.terms")}
            </Link>{" "}
            |{" "}
            <Link
              to="/privacypolicy"
              className="fw-bold"
              style={{ color: "#ffffff", textDecoration: "none" }}
            >
              {t("ui.privacy")}
            </Link>{" "}
            |{" "}
            <Link
              to="/paymentpolicy"
              className="fw-bold"
              style={{ color: "#ffffff", textDecoration: "none" }}
            >
              {t("ui.paymentPolicy")}
            </Link>{" "}
            |{" "}
            <Link
              to="/contactus"
              className="fw-bold"
              style={{ color: "#ffffff", textDecoration: "none" }}
            >
              {t("ui.contactUs")}
            </Link>
          </Col>
        </Row>
      </div>
    </>
  );
}

export default Footer;
