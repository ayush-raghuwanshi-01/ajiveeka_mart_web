import React from "react";
import { Row, Col, Form } from "react-bootstrap";
import SectionHeader from "../Shared/SectionHeader";

const MobileDetails = () => (
  <>
    <SectionHeader title="स्व सहायता समूह मोबाइल धारक का विवरण" />

    <Row className="g-3">
      <Col md={6}>
        <Form.Group>
          <Form.Label>
            मोबाइल धारक का नाम <span style={{ color: "red" }}>*</span>
          </Form.Label>
          <Form.Control
            type="text"
            placeholder="मोबाइल धारक का नाम"
          />
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label>
            पद का नाम <span style={{ color: "red" }}>*</span>
          </Form.Label>
          <Form.Control
            type="text"
            placeholder="पद का नाम"
          />
        </Form.Group>
      </Col>
    </Row>
  </>
);

export default MobileDetails;
