import React from "react";
import { Row, Col, Form } from "react-bootstrap";
import SectionHeader from "../Shared/SectionHeader";

const BankDetails = ({ shgData }) => {
  const bankData = shgData?.srlm;

  return (
    <>
      <SectionHeader title="Bank Account Details" />
      <Row className="g-3">
        <Col md={6}>
          <Form.Group>
            <Form.Label>Bank Name</Form.Label>
            <Form.Control
              type="text"
              value={bankData?.srlmBankDetailsBean?.bankName || ""}
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>Branch Name</Form.Label>
            <Form.Control
              type="text"
              value={bankData?.srlmBankDetailsBean?.branchName || ""}
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>Account Number</Form.Label>
            <Form.Control
              type="text"
              value={bankData?.bankAccountNo || ""}
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>IFSC</Form.Label>
            <Form.Control
              type="text"
              value={bankData?.srlmBankDetailsBean?.ifscCode || ""}
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>
      </Row>
    </>
  );
};

export default BankDetails;