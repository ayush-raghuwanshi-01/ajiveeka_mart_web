import { React, useState } from "react";
import { Navbar, Container, Dropdown, Image } from "react-bootstrap";
import { FaUserCircle } from "react-icons/fa";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { LogoutModal } from "../../Modal/LogoutModal";
import { getAdminRoleLabel } from "../../../utils/adminBranding";
import "./TopBar.css";
import { FaBars } from "react-icons/fa";

const Topbar = ({ setIsSidebarOpen }) => {
  const location = useLocation();
  const currentPath = location.pathname;

  const pageTitles = {
    "/admin": "Dashboard",
    "/admin/dashboard": "Dashboard",

    "/admin/viewSHG": "SHG Information",
    "/admin/viewMyDepartmentUser": "Officers Information",

    "/admin/shgProductMapping": "SHG Product Mapping",
    "/admin/shgProductMappingApproval": "SHG Product Mapping Approval",

    "/admin/requirementListUser": "Purchase Requests",
    "/admin/manageProduct": "Manage Product",
    "/admin/addProduct": "Add Product",

    "/admin/manageCategory": "Manage Category",
    "/admin/addProductCategory": "Add Product Category",

    "/admin/buyersList": "Customer's List",

    "/admin/viewinventory": "View Inventory",
    "/admin/addinventory": "Inventory",
    "/admin/addinventoryform": "Add Inventory",
    "/admin/editinventory": "Edit Inventory",

    "/admin/MpMartMis1": "MpMart MIS",
    "/admin/odopDistrictForm": "Odop District Form",

    "/admin/viewWarehouse": "View Warehouse",
    "/admin/addWarehouse": "Add Warehouse",

    "/admin/shgPaymentDetails": "SHG Payment Details",
    "/admin/sanctionOrders": "Sanction Orders",

    "/admin/addService": "Add Service",
    "/admin/view-services": "View All Services",

    "/admin/serviceProviderApprovalList": "Service Provider Approval",
    "/admin/servicesApprovalList": "Services Approval",
    "/admin/serviceRequest": "District Service Request",
    "/admin/serviceRequestList": "Service Request List",

    "/admin/shgRegistrationReport": "SHG Registration Report",
    "/admin/productPublishedReport": "Product Published Report",
    "/admin/inventorySummaryReport": "Inventory Summary Report",
    "/admin/orderSummaryReport": "Order Summary Report",
    "/admin/collectionReport": "Collection Report",
    "/admin/disbursementReport": "Disbursement Report",

    "/admin/changepasswordadmin": "Change Password",
    "/admin/edit-profile": "Edit Profile",
  };

  // Strip basename (e.g. /aajiveekamart) so keys match /admin/...
  const pathOnly = currentPath.replace(/^\/aajiveekamart(?=\/|$)/, "");
  const normalizedPath = pathOnly.replace(/\/$/, "") || "/admin";

  // Dynamic routes end with numeric id (e.g. /admin/addinventoryform/60) —
  // match longest known prefix so the id is never shown as the page title.
  const resolvePageTitle = (path) => {
    if (pageTitles[path]) return pageTitles[path];
    const segments = path.split("/").filter(Boolean);
    while (segments.length > 1) {
      const prefix = "/" + segments.join("/");
      if (pageTitles[prefix]) return pageTitles[prefix];
      // drop trailing numeric id / uuid-like segment and retry
      const last = segments[segments.length - 1];
      if (/^\d+$/.test(last) || /^[0-9a-f-]{8,}$/i.test(last)) {
        segments.pop();
        const withoutId = "/" + segments.join("/");
        if (pageTitles[withoutId]) return pageTitles[withoutId];
        continue;
      }
      break;
    }
    const fallbackSeg = segments.filter((s) => !/^\d+$/.test(s)).pop() || "admin";
    return (
      fallbackSeg
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase()) || "Dashboard"
    );
  };

  const pageTitle = resolvePageTitle(normalizedPath);
  const { user, demography, logoutUser } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();
  // Example user data (replace later with AuthContext)
  // const user = {
  //   name: "Sonali Vijaywargiya",
  //   role: "Admin",
  // };
  const roleLabel = getAdminRoleLabel(user, demography);
  const handleLogout = () => {
    logoutUser();
    // navigate("/login");
  };

  const handleEditProfile = () => {
    // Navigate to profile page
    //alert("Redirecting to Edit Profile...");
    navigate("/admin/edit-profile");
  };

  const handleChangePassword = () => {
    navigate("/admin/changepasswordadmin");
  };

  return (
    <Navbar expand="lg" className="topbar shadow-sm bg-white px-3">
      <Container fluid className="justify-content-between">
        <FaBars
          size={20}
          style={{ cursor: "pointer" }}
          onClick={() => setIsSidebarOpen((prev) => !prev)}
        />

        {/* Left side */}
        <h5 className="m-0 text-primary fw-bold">{pageTitle}</h5>
        {/* Right side - User Section */}
        <Dropdown align="end">
          <Dropdown.Toggle
            variant="light"
            id="dropdown-user"
            className="d-flex align-items-center border-0 bg-transparent"
          >
            <FaUserCircle size={32} className="text-primary me-2" />
            <div className="text-start">
              <div className="fw-semibold text-dark">{user.username}</div>
              <small className="text-muted">{roleLabel}</small>
            </div>
          </Dropdown.Toggle>

          <Dropdown.Menu className="shadow-sm border-0 mt-2">
            {user.role !== "ROLE_SHG" && (
              <Dropdown.Item onClick={handleEditProfile}>
                ✏️ Edit Profile
              </Dropdown.Item>
            )}
            {user.role !== "ROLE_SHG" && <Dropdown.Divider />}
            {/* <Dropdown.Divider /> */}
            <Dropdown.Item onClick={handleChangePassword}>
              ✏️ Change Password
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item
              onClick={() => setShowLogoutModal(true)}
              className="text-danger"
            >
              🚪 Logout
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </Container>

      <LogoutModal
        show={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
      />
    </Navbar>
  );
};

export default Topbar;