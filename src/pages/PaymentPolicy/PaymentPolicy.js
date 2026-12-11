import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import "./PaymentPolicy.css";

const asList = (value) => (Array.isArray(value) ? value : []);

const PaymentPolicy = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("shipping");

  const renderContent = () => {
    if (activeTab === "shipping") {
      const blocks = asList(t("legal.payment.shipping.blocks", { returnObjects: true }));
      return (
        <>
          <h3>{t("legal.payment.shipping.title")}</h3>
          <p>{t("legal.payment.shipping.intro")}</p>
          {blocks.map((block) => (
            <div key={block.heading}>
              <h5>{block.heading}</h5>
              <p>{block.text}</p>
            </div>
          ))}
        </>
      );
    }

    if (activeTab === "return") {
      const groups = asList(t("legal.payment.return.groups", { returnObjects: true }));
      const approved = asList(t("legal.payment.return.approved", { returnObjects: true }));
      return (
        <>
          <h3>{t("legal.payment.return.title")}</h3>
          <p>{t("legal.payment.return.intro")}</p>
          {groups.map((group) => (
            <div key={group.heading}>
              <h5>{group.heading}</h5>
              <ul>
                {asList(group.items).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
          <p>{t("legal.payment.return.after")}</p>
          <h5>{t("legal.payment.return.approvedHeading")}</h5>
          <ul>
            {approved.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <b>{t("legal.payment.return.note")}</b>
        </>
      );
    }

    const reasons = asList(t("legal.payment.cancellation.reasons", { returnObjects: true }));
    const items = asList(t("legal.payment.cancellation.items", { returnObjects: true }));
    return (
      <>
        <h3>{t("legal.payment.cancellation.title")}</h3>
        <p>{t("legal.payment.cancellation.intro")}</p>
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{t("legal.payment.cancellation.rights")}</p>
        <ul>
          {reasons.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </>
    );
  };

  return (
    <div className="policy-container">
      <div className="policy-sidebar">
        <button
          className={activeTab === "shipping" ? "active" : ""}
          onClick={() => setActiveTab("shipping")}
        >
          {t("legal.payment.shippingTab")}
        </button>
        <button
          className={activeTab === "return" ? "active" : ""}
          onClick={() => setActiveTab("return")}
        >
          {t("legal.payment.returnTab")}
        </button>
        <button
          className={activeTab === "cancellation" ? "active" : ""}
          onClick={() => setActiveTab("cancellation")}
        >
          {t("legal.payment.cancelTab")}
        </button>
      </div>

      <div className="policy-content">{renderContent()}</div>
    </div>
  );
};

export default PaymentPolicy;
