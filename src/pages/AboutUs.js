import React from "react";
import { Container, Row, Col, Button, Card } from "react-bootstrap";
import { useTranslation } from "react-i18next";

const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "";
const cmImage=`${IMAGE_BASE_URL}/images/mohan-yadav.png`
const AboutUs = () => {
  const { t } = useTranslation();
  return (
    <div className="about-section">
      <Container>
        {/* ABOUT CONTENT */}
        <Row className="align-items-center">
          <Col md={7}>
          <h2 className="about-title">{t("ui.aboutTitle")}</h2>

<p className="about-text">
 Under the Jeevan Shakti Yojana launched by the Honorable Chief Minister, women in the urban
areas of the state received employment and manufactured approximately 1.1 million masks
from their homes.
</p>

<p className="about-text">
  Following the success of this scheme, and as per the instructions of the Honorable Chief
Minister, with the objective of increasing the participation of women's self-help groups and
expanding employment opportunities, the task of manufacturing school uniforms for
approximately 6.4 million students from classes 1 to 8 studying in government schools is being
undertaken through these groups. Under this scheme, women from self-help groups registered
with the State Rural Livelihood Mission, Urban Livelihood Mission, and the Women and Child
Development Department will prepare the uniforms from their homes. This will ensure that
students receive free and easily accessible high-quality uniforms, and the women will earn Rs.
600 per student. This scheme will generate approximately Rs. 400 crore for the women of the
state through the provision of these uniforms.
</p>

<p className="about-text">
  The implementation of this scheme is being done online through the portal developed by
MPSEDC. The beneficiary women's groups under this scheme need to register on the portal free
of charge, after which they will receive work orders for schools in their area via SMS. 75% of the
amount mentioned in the work order will be released as the first installment, which will be
automatically disbursed by the portal upon issuance of the work order. The remaining 25% will
be paid proportionally after the self-help group delivers the uniforms.

</p>

<p className="about-text">
  In the future, work orders for other items used in various departments, such as sheets and
bandages used in government hospitals, will also be given to registered self-help groups through
this portal. Additionally, efforts will be made to encourage private institutions to also provide
work orders to these groups through this portal as per their requirements.
</p>




          </Col>

          {/* CM IMAGE */}
          <Col md={5} className="text-center">
            <div className="cm-wrapper">
              <img
                src={cmImage}
                alt="Honorable CM"
                className="cm-image"
              />
              <Card className="cm-card">
                <Card.Body>
                  <h6 className="mb-1">SHREE MOHAN YADAV</h6>
                  <small>Honorable Chief Minister,</small>
                  <br />
                  <small>Madhya Pradesh</small>
                </Card.Body>
              </Card>
            </div>
          </Col>
        </Row>

        {/* STATS */}
        <Container
         className="my-5 stats-container"
         style={{
           borderRadius: "18px",
           padding: "50px 25px",
         }}
       >
         <Row className="text-center align-items-center">
           {/* 1 - Unique Products */}
           <Col md={3} sm={6} className="mb-4">
             <div className="stat-box enhanced-stat">
               <div className="stat-icon-wrapper enhanced-icon">
                 <img
                   src={`${process.env.REACT_APP_IMAGE_BASE_URL}/icons/shoppingbag.png`}
                   alt="Unique Products"
                   className="stat-icon"
                 />
               </div>
               <p className="stat-title">No. of unique products</p>
               <h3 className="stat-value">386</h3>
             </div>
           </Col>
       
           {/* 2 - Total Products */}
           <Col md={3} sm={6} className="mb-4">
             <div className="stat-box enhanced-stat">
               <div className="stat-icon-wrapper enhanced-icon">
                 <img
                   src={`${process.env.REACT_APP_IMAGE_BASE_URL}/icons/shoppingbag.png`}
                   alt="Total Products"
                   className="stat-icon"
                 />
               </div>
               <p className="stat-title">Total products</p>
               <h3 className="stat-value">6695</h3>
             </div>
           </Col>
       
           {/* 3 - Registered Buyers */}
           <Col md={3} sm={6} className="mb-4">
             <div className="stat-box enhanced-stat">
               <div className="stat-icon-wrapper enhanced-icon">
                 <img
                   src={`${process.env.REACT_APP_IMAGE_BASE_URL}/icons/user.png`}
                   alt="Registered Buyers"
                   className="stat-icon"
                 />
               </div>
               <p className="stat-title">No. of Registered Buyers</p>
               <h3 className="stat-value">10008</h3>
             </div>
           </Col>
       
           {/* 4 - Purchase Requests */}
           <Col md={3} sm={6} className="mb-4">
             <div className="stat-box enhanced-stat">
               <div className="stat-icon-wrapper enhanced-icon">
                 <img
                   src={`${process.env.REACT_APP_IMAGE_BASE_URL}/icons/cartbag.png`}
                   alt="Purchase Request"
                   className="stat-icon"
                 />
               </div>
               <p className="stat-title">No. of Purchase Request</p>
               <h3 className="stat-value">66808</h3>
             </div>
           </Col>
         </Row>
       </Container>
      </Container>
    </div>
  );
};

export default AboutUs;
