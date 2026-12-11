import React from "react";
import { Container, Row, Col } from "react-bootstrap";

function PopularProducts() {
  return (
    <Container className="mt-5">
      <Row className="popular-section">
        {/* Left Section (Product Card) */}
        <Col md={5}>
          <h4 className="fw-bold">
            MOST POPULAR PRODUCTS <span className="fw-light">(AS PER CITIES)</span>
          </h4>
          <p className="city-badge">
            <strong>▶ </strong> Gwalior
          </p>

          <div className="product-card">
            <img src="./img/product-1.jpg" alt="Bamboo Ship" />
            <div className="product-info">
              <h5>Bamboo Ship</h5>
              <p className="rating">⭐ 4.8</p>
              <p>Rs. 720 / piece</p>
            </div>
          </div>

          {/* Small Thumbnail Images */}
          <div className="mt-3 d-flex gap-2 small-thumbnails">
            <img src="./img/product-2.jpg" alt="Marble" />
            <img src="./img/product-3.jpg" alt="Painting" />
          </div>
        </Col>

        {/* Right Section (City Map) */}
        <Col
          md={7}
          className="d-flex align-items-center justify-content-center"
        >
          <img src="./img/mp-map.png" className="city-map" alt="City Map" />
        </Col>
      </Row>
    </Container>
  );
}

export default PopularProducts;
