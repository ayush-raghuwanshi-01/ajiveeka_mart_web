import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { useTranslation } from "react-i18next";

const asList = (value) => (Array.isArray(value) ? value : []);

const PrivacyPolicy = () => {
  const { t } = useTranslation();
  const sections = asList(t("legal.privacy.sections", { returnObjects: true }));

  return (
    <section className="tc-section">
      <Container>
        <Row className="justify-content-center">
          <Col lg={9} md={10}>
            <div className="tc-wrapper">
              <h2 className="tc-title">{t("legal.privacy.title")}</h2>

              {sections.map((section) => (
                <div className="tc-block" key={section.heading}>
                  <h5>{section.heading}</h5>
                  {asList(section.groups).map((group) => (
                    <div key={group.heading}>
                      <h6>{group.heading}</h6>
                      <ul>
                        {asList(group.items).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      {group.note && <p>{group.note}</p>}
                    </div>
                  ))}
                  {asList(section.items).length > 0 && (
                    <ul>
                      {asList(section.items).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                  {asList(section.paragraphs).map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              ))}
            </div>

            <p className="tc-footer text-center">
              {t("legal.privacy.updated")} <strong>{t("legal.privacy.updatedValue")}</strong>
            </p>
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default PrivacyPolicy;
