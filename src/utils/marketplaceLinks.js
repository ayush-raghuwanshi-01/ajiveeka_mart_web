const BRAND =
  (process.env.REACT_APP_MARKETPLACE_BRAND || "Aajeevika Mart").trim();
const AMAZON_BASE =
  process.env.REACT_APP_AMAZON_SEARCH_BASE || "https://www.amazon.in/s";
const FLIPKART_BASE =
  process.env.REACT_APP_FLIPKART_SEARCH_BASE || "https://www.flipkart.com/search";

/** Build marketplace search query: "Aajeevika Mart {productName}" */
export function buildMarketplaceQuery(productName) {
  const name = (productName || "").toString().trim();
  return name ? `${BRAND} ${name}` : BRAND;
}

export function getAmazonSearchUrl(productName) {
  const q = buildMarketplaceQuery(productName);
  return `${AMAZON_BASE}?k=${encodeURIComponent(q)}`;
}

export function getFlipkartSearchUrl(productName) {
  const q = buildMarketplaceQuery(productName);
  return `${FLIPKART_BASE}?q=${encodeURIComponent(q)}`;
}

export function openMarketplaceSearch(url) {
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}
