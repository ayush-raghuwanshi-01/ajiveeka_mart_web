import api from "./api";

export const getUnipayPortalSsoRedirect = async () => {
  return api.get("/api/unipay/portal/sso-redirect");
};
