import React from "react";
import { sanitizeText } from "../../utils/security";
const SectionHeader = ({ title }) => (
  <div className="section-header mb-3 mt-4">
    <h5 className="fw-bold text-primary border-bottom pb-2">
      <i className="bi bi-folder2-open me-2"></i>
      {sanitizeText(title)}
    </h5>
  </div>
);

export default SectionHeader;
