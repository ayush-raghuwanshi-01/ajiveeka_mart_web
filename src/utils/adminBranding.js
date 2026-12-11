/**
 * Admin shell branding helpers (TopBar role label + Sidebar org name).
 */

export function getAdminRoleLabel(user, demography) {
  const role = typeof user?.role === "string" ? user.role : "";
  const type = demography?.demographyTypeName || "";

  if (role.includes("WAREHOUSE")) return "Role Warehouse User";
  if (role.includes("SHG")) return "Role SHG User";

  if (role.includes("DEPARTMENT")) {
    if (type === "State") return "Role State User";
    if (type === "District") return "Role Dist User";
    if (type === "Block") return "Role Block User";
  }

  return role || "";
}

export function getAdminOrgDisplayName(demography) {
  const name =
    demography?.orgDisplayName ||
    demography?.districtName ||
    "";
  const trimmed = typeof name === "string" ? name.trim() : "";
  return trimmed || "Aajiveekamart";
}
