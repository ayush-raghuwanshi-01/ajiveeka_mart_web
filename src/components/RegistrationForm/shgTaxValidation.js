const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const normalizePan = (value) => {
  if (!value || !String(value).trim()) return "";
  return String(value).trim().toUpperCase();
};

export const normalizeGstin = (value) => {
  if (!value || !String(value).trim()) return "";
  return String(value).trim().toUpperCase();
};

export const validatePanOptional = (pan) => {
  const normalized = normalizePan(pan);
  if (!normalized) return "";
  if (normalized.length !== 10) {
    return "PAN must be exactly 10 characters.";
  }
  if (!PAN_REGEX.test(normalized)) {
    return "Invalid PAN format. Expected 5 letters, 4 digits, 1 letter.";
  }
  return "";
};

export const validateGstinOptional = (gstin) => {
  const normalized = normalizeGstin(gstin);
  if (!normalized) return "";
  if (normalized.length !== 15) {
    return "GSTIN must be exactly 15 characters.";
  }
  if (!GSTIN_REGEX.test(normalized)) {
    return "Invalid GSTIN format. Expected a valid 15-character GSTIN.";
  }
  return "";
};

export const validateGstAndPanOptional = (gstin, pan) => {
  const panErr = validatePanOptional(pan);
  if (panErr) return panErr;
  return validateGstinOptional(gstin);
};
