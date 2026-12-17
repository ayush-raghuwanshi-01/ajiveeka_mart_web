import axios from "axios";
import React, { useEffect, useState } from "react";
import { Accordion, Button, Container, Row, Col, Modal } from "react-bootstrap";
import { API_BASE } from "../services/inventoryService";

function NewsAndFaq() {
const [data, setData] = useState("");
 const [faqs, setFaqs] = useState([]); // all FAQs
 const [showModal, setShowModal] = useState(false); // modal state

const api = async () => {
  try {
    const response = await axios.get(`${API_BASE}/home/homeDetails`);
    const { unwrapApiResponse } = await import("../utils/apiResponse");
    const payload = unwrapApiResponse(response.data);
    setData(payload && typeof payload === "object" ? payload : response.data);
  } catch (error) {
    console.error(error);
  }
}

const fetchFaqs = async () => {
    try {
      const response = await axios.get(`${API_BASE}/home/faqsall`);
      const { unwrapApiResponse } = await import("../utils/apiResponse");
      const faqsPayload = unwrapApiResponse(response.data);
      const faqsList = Array.isArray(faqsPayload) ? faqsPayload : [];
      // Filter active FAQs and sort by id DESC
      const activeFaqs = faqsList
        .filter(faq => faq.isActive)
        .sort((a, b) => b.id - a.id);
      setFaqs(activeFaqs);
    } catch (error) {
      console.error("Error fetching FAQs:", error);
    }
  };

useEffect(() => {
 api();
 fetchFaqs();
}, [])

  // latest 5 FAQs for main page
  const latestFaqs = faqs.slice(0, 5);

  return (
    <>
      {/* ===== Stats Section ===== */}
      <div className="stats-strip-wrapper">
        <Container>
          <div className="stats-strip-card">
            <div className="stats-strip-inner">

              {/* 1 - Women Artisans */}
              <div className="stats-strip-item">
                <div className="stats-strip-icon-wrap">
                  <img
                    src={`${process.env.REACT_APP_IMAGE_BASE_URL}/icons/user.png`}
                    alt="Women Artisans"
                    className="stats-strip-icon"
                  />
                </div>
                <div className="stats-strip-text">
                  <h3 className="stats-strip-value">{data.registeredUser || "2,50,000+"}</h3>
                  <p className="stats-strip-label">Women Artisans Empowered</p>
                </div>
              </div>

              <div className="stats-strip-divider" />

              {/* 2 - Authentic Products */}
              <div className="stats-strip-item">
                <div className="stats-strip-icon-wrap">
                  <img
                    src={`${process.env.REACT_APP_IMAGE_BASE_URL}/icons/shoppingbag.png`}
                    alt="Authentic Products"
                    className="stats-strip-icon"
                  />
                </div>
                <div className="stats-strip-text">
                  <h3 className="stats-strip-value">{data.totalProduct || "50,000+"}</h3>
                  <p className="stats-strip-label">Authentic Products Online</p>
                </div>
              </div>

              <div className="stats-strip-divider" />

              {/* 3 - Districts Covered */}
              <div className="stats-strip-item">
                <div className="stats-strip-icon-wrap">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#a50044"/>
                  </svg>
                </div>
                <div className="stats-strip-text">
                  <h3 className="stats-strip-value">55+</h3>
                  <p className="stats-strip-label">Districts Covered</p>
                </div>
              </div>

              <div className="stats-strip-divider" />

              {/* 4 - Happy Customers */}
              <div className="stats-strip-item">
                <div className="stats-strip-icon-wrap">
                  <img
                    src={`${process.env.REACT_APP_IMAGE_BASE_URL}/icons/cartbag.png`}
                    alt="Happy Customers"
                    className="stats-strip-icon"
                  />
                </div>
                <div className="stats-strip-text">
                  <h3 className="stats-strip-value">{data.productsDelivered || "1,00,000+"}</h3>
                  <p className="stats-strip-label">Happy Customers</p>
                </div>
              </div>

            </div>
          </div>
        </Container>
      </div>

      {/* ===== FAQ Section ===== */}
      <div className="faq-section-wrapper">
        <Container>
          <div className="faq-header">
                <h2 className="faq-main-title">HAVE ANY QUESTIONS? </h2>
                <Button className="btn btn-outline-primary px-4 rounded-pill fw-semibold" onClick={() => setShowModal(true)}>
                  View all FAQs
                </Button>
              </div>
          <Row className="align-items-center">
            {/* Left: FAQ content */}
            <Col lg={8} md={7} sm={12}>
              

              <Accordion defaultActiveKey="0" id="faqAccordion" className="faq-accordion mt-3">
                {latestFaqs.map((faq, index) => (
                  <Accordion.Item eventKey={index.toString()} key={faq.id} className="faq-item">
                    <Accordion.Header className="faq-accordion-header">{faq.questionEn}</Accordion.Header>
                    <Accordion.Body className="faq-accordion-body">{faq.answerEn}</Accordion.Body>
                  </Accordion.Item>
                ))}
              </Accordion>
            </Col>

            {/* Right: Calling image */}
            <Col lg={4} md={5} sm={12} className="faq-image-col d-none d-md-flex">
              <div className="faq-image-wrap">
                <img
                  src={`${process.env.REACT_APP_IMAGE_BASE_URL}/images/calling.png`}
                  alt="Customer Support"
                  className="faq-calling-img"
                />
              </div>
            </Col>
          </Row>
        </Container>
      </div>

       {/* ===== Modal for all FAQs ===== */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>All FAQs</Modal.Title>
        </Modal.Header>
        <Modal.Body
          style={{
            maxHeight: "70vh", // limit height
            overflowY: "auto",  // vertical scroll
          }}
        >
          <Accordion defaultActiveKey="0">
            {faqs.map((faq, index) => (
              <Accordion.Item eventKey={index.toString()} key={faq.id}>
                <Accordion.Header>{faq.questionEn}</Accordion.Header>
                <Accordion.Body>{faq.answerEn}</Accordion.Body>
              </Accordion.Item>
            ))}
          </Accordion>
        </Modal.Body>
      </Modal>

    </>
  );
}

export default NewsAndFaq;
