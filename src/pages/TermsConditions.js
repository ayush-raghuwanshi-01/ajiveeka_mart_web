import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { useTranslation } from "react-i18next";

const asList = (value) => (Array.isArray(value) ? value : []);

const TermsConditions = () => {
  const { t } = useTranslation();
  const sections = asList(t("legal.terms.sections", { returnObjects: true }));

  return (
    <section className="tc-section">
      <Container>
        <Row className="justify-content-center">
          <Col lg={9} md={10}>
            <div className="tc-wrapper">
              <h2 className="tc-title">{t("legal.terms.title")}</h2>

              <p className="text-muted mb-4">
                {t("legal.terms.effective")}
              </p>

              {sections.map((section) => (
                <div className="tc-block" key={section.heading}>
                  <h5>{section.heading}</h5>
                  {section.intro && <p>{section.intro}</p>}
                  {asList(section.paragraphs).map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {asList(section.items).length > 0 && (
                    <ul>
                      {asList(section.items).map((item) => (
                        <li key={`${item.label || ""}-${item.text}`}>
                          {item.label && <strong>{item.label} </strong>}
                          {item.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default TermsConditions;
