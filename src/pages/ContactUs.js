import React from "react";
import { Container, Row, Col, Card } from "react-bootstrap";
import { useTranslation } from "react-i18next";

const ContactUs = () => {
  const { t } = useTranslation();
  return (
    <section className="contact-section">
      <Container>
        {/* Header */}
        <Row className="justify-content-center mb-5">
          <Col md={10} lg={8} className="text-center">
            <h2 className="policy-title">{t("ui.contactUs")}</h2>
            <p className="contact-subtitle">
              {t("ui.contactSubtitle")}
            </p>
          </Col>
        </Row>

        {/* Contact Info Boxes */}
        <Row className="justify-content-center g-4">
          <Col md={6} sm={6}>
            <Card className="contact-card">
              <Card.Body>
                <div className="contact-icon">📍</div>
                <h6 className="contact-heading">{t("ui.officeAddress")}</h6>
                <p className="contact-text">
                 Madhya Pradesh State Rural Livelihood Mission (MPSRLM) 
                  <br />
                 1st Floor, Vikas Bhawan , Arera Hills , Bhopal
                </p>
              </Card.Body>
            </Card>
          </Col>

          <Col md={6} sm={6}>
            <Card className="contact-card">
              <Card.Body>
                <div className="contact-icon">📞</div>
                <h6 className="contact-heading">{t("ui.phoneSupport")}</h6>
                <p className="contact-text"> 0755 - 4861262, 63</p>
              </Card.Body>
            </Card>
          </Col>

          
        </Row>
      </Container>
    </section>
  );
};

export default ContactUs;
