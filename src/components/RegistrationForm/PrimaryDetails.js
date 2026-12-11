import React from "react";
import { Row, Col, Form } from "react-bootstrap";
import SectionHeader from "../Shared/SectionHeader";

const PrimaryDetails = ({ shgData, whatsappMobile, setWhatsappMobile }) => {
  const srlm = shgData?.srlm || {};
  const location = srlm.location || {};

  // Mobile number from API (can come from two possible fields)
  //const existingMobile = shgData?.newMobileNumber || srlm.mobileNo;
  const existingMobile = whatsappMobile || srlm.mobileNo || "";
  console.log("shgData", shgData);
  return (
    <>
      <SectionHeader title="Primary Details " />

      <Row className="g-3">
        {/* समूह का नाम */}
        <Col md={4}>
          <Form.Group>
            <Form.Label>Group Name</Form.Label>
            <Form.Control
              type="text"
              value={srlm.groupName || ""}
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        {/* समूह कोड */}
        <Col md={4}>
          <Form.Group>
            <Form.Label>Group Code</Form.Label>
            <Form.Control
              type="text"
              value={srlm.shgGroupCode || ""}
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        {/* पंजीकरण तिथि */}
        <Col md={4}>
          <Form.Group>
            <Form.Label>Registration Date</Form.Label>
            <Form.Control
              type="text"
              value={srlm.strgroupFormationDate || ""}
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        {/* मोबाइल नंबर */}
        <Col md={6}>
          {/* <Form.Group>
            <Form.Label>वैकल्पिक नंबर / व्हाट्सएप नंबर</Form.Label>
            <Form.Control
              type="text"
              placeholder="वैकल्पिक नंबर / व्हाट्सएप नंबर"
              defaultValue={existingMobile || ""}
             // ✅ Disable if data already exists
            />
          </Form.Group> */}
          <Form.Group>
            <Form.Label>Alternate Number / WhatsApp Number</Form.Label>
            <Form.Control
              type="text"
              placeholder="Alternate Number / WhatsApp Number"
              defaultValue={existingMobile || ""}
              maxLength={10}
              //  Only digits allowed
              onInput={(e) => {
                //e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
                const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                setWhatsappMobile(val);
              }}
              //  Browser-level 10 digit validation
              pattern="[6-9][0-9]{9}"
              title="Mobile number must be 10 digits starting with 6, 7, 8 or 9"
            />
          </Form.Group>
        </Col>

        {/* राज्य */}
        <Col md={4}>
          <Form.Group>
            <Form.Label>State</Form.Label>
            <Form.Control
              type="text"
              value="Madhya Pradesh"
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        {/* जिला */}
        <Col md={4}>
          <Form.Group>
            <Form.Label>District</Form.Label>
            <Form.Control
              type="text"
              value={
                location.district?.demoGraphyNameEnglish ||
                srlm?.districtName ||
                ""
              }
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>

        {/* विकासखंड */}
        <Col md={4}>
          <Form.Group>
            <Form.Label>Block</Form.Label>
            <Form.Control
              type="text"
              value={
                location.block?.demoGraphyNameEnglish || srlm?.blockName || ""
              }
              readOnly
              style={{ backgroundColor: "#e9ecef" }}
            />
          </Form.Group>
        </Col>
      </Row>
    </>
  );
};

export default PrimaryDetails;
