/**
 * Shared client-side validation rules (web + keep in sync with Flutter UtilFunction).
 * Canonical password = strongest intern Signup rule.
 */

export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
export const PINCODE_REGEX = /^[1-9]\d{5}$/;
export const ADDRESS_REGEX = /^[A-Za-z0-9\s,./#()&:'-]+$/;
export const NAME_PERSON_REGEX = /^[A-Za-z\s.'-]+$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const ACCOUNT_NO_REGEX = /^\d{9,18}$/;
export const OTP_4_TO_6_REGEX = /^\d{4,6}$/;
/** SHG / group code — alphanumeric, 3–30 chars */
export const SHG_CODE_REGEX = /^[A-Za-z0-9]{3,30}$/;
/** Soft client cap for cart line quantity (stock still wins) */
export const MAX_CART_QTY = 99;

/** 8–64 chars, upper + lower + digit + special, no spaces */
export const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_\-+=<>?/{}[\]~])\S{8,64}$/;

export const STRONG_PASSWORD_MESSAGE =
  "Password must be 8–64 characters, include uppercase, lowercase, number, and special character, with no spaces.";

export const CATEGORY_NAME_REGEX = /^[A-Za-z0-9\s,.'()&/-]{3,50}$/;
export const HINDI_TEXT_REGEX = /^[\u0900-\u097F\s.,()-]+$/;
export const AMOUNT_2DP_REGEX = /^\d+(\.\d{1,2})?$/;
export const QUANTITY_2DP_REGEX = /^\d+(\.\d{1,2})?$/;
/** Matches tbl_inventory money columns stored as DOUBLE(10,2). */
export const MAX_MONEY_AMOUNT = 99999999.99;
/** Business cap: inventory sale / payable price cannot exceed 1 lakh. */
export const MAX_SALE_PRICE = 100000;
/** Matches tbl_inventory quantity_* INT columns. */
export const MAX_INVENTORY_QTY = 2147483647;

export function isMoneyWithinDbLimit(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= MAX_MONEY_AMOUNT;
}

export function rejectPasswordSameAsIdentifiers(password, { email, mobile } = {}) {
  if (email && password.toLowerCase() === String(email).trim().toLowerCase()) {
    return "Password must not be the same as your email.";
  }
  if (mobile && password === String(mobile).trim()) {
    return "Password must not be the same as your mobile number.";
  }
  return null;
}

export function isRepeatedDigitAccount(accountNo) {
  const a = String(accountNo || "").trim();
  return /^0+$/.test(a) || /^(\d)\1+$/.test(a);
}

/** Escape text before interpolating into HTML (e.g. SweetAlert option labels). */
export function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const ALLOWED_IMAGE_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/bmp",
];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

/** @returns {string|null} error message or null if OK */
export function validateImageFile(file, { maxBytes = MAX_IMAGE_BYTES, types = ALLOWED_IMAGE_MIME } = {}) {
  if (!file) return "Please select an image file.";
  if (!types.includes(file.type)) {
    return "Only JPG, PNG, WEBP or BMP images are allowed.";
  }
  if (file.size > maxBytes) {
    return `Image must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  }
  return null;
}
