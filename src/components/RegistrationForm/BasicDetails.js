import React from "react";
import { Row, Col, Form } from "react-bootstrap";
import SectionHeader from "../Shared/SectionHeader";

const BasicDetails = () => (
  <>
    <SectionHeader title="स्व सहायता समूह विवरण" />
    <Row className="g-3">
      <Col md={6}>
        <Form.Group>
          <Form.Label>विभाग का नाम</Form.Label>
          <Form.Control type="text" value="Department of Panchayat and Rural Development" readOnly />
        </Form.Group>
      </Col>
      <Col md={6}>
        <Form.Group>
          <Form.Label>राज्य ग्रामीण आजीविका मिशन</Form.Label>
          <Form.Control type="text" value="Madhya Pradesh State Rural Livelihood Mission" readOnly />
        </Form.Group>
      </Col>
    </Row>
  </>
);

export default BasicDetails;
