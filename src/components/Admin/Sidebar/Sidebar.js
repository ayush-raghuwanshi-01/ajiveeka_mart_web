import React, { useState, useEffect } from "react";
import { Collapse, Nav, Spinner } from "react-bootstrap";
import {
  FaChevronDown,
  FaChevronUp,
  FaBars,
  FaTimes,
  FaRegCircle
} from "react-icons/fa";
import { FaAngleRight } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "./Sidebar.css";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import { getAdminOrgDisplayName } from "../../../utils/adminBranding";

const Sidebar = ({ isSidebarOpen, setIsSidebarOpen }) => {
  const navigate = useNavigate();
  const { user: authUser, demography: authDemography } = useAuth();
  const demography =
    authDemography ||
    JSON.parse(localStorage.getItem("demography") || "{}") ||
    {};
  const demographyType = demography?.demographyTypeName;
  const MENUS = ["Inventory", "View Inventory", "View Warehouse", "MpMart MIS", "Purchase Requests", "Odop District Form", "Customer's List", "View All Receipt", "SHG Payment Details", "Sanction Orders"];
  const user = authUser || JSON.parse(localStorage.getItem("user") || "{}");
  const userRole = user?.role;
  const orgDisplayName = getAdminOrgDisplayName(demography);

  const [openMenu, setOpenMenu] = useState(null);
  const [menus, setMenus] = useState([]);
  const [submenus, setSubmenus] = useState([]);
  const [loading, setLoading] = useState(true);

  const toggleMenu = (menuId) => {
    setOpenMenu(openMenu === menuId ? null : menuId);
  };

  useEffect(() => {
    api.get(`${process.env.REACT_APP_API_URL}/api/nav/sidebar`)
      .then((res) => {
        const body = res.data || {};
        // Dual-read: ApiResponse {status:true,data:{menus}} or legacy {status:"SUCCESS",menus}
        let menusPayload = null;
        let submenusPayload = null;
        if (body.status === true && body.data && typeof body.data === "object") {
          menusPayload = body.data.menus;
          submenusPayload = body.data.submenus;
        } else if (body.status === "SUCCESS") {
          menusPayload = body.menus;
          submenusPayload = body.submenus;
        }
        if (Array.isArray(menusPayload)) setMenus(menusPayload);
        if (Array.isArray(submenusPayload)) setSubmenus(submenusPayload);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Sidebar API error:", err);
        setLoading(false);
      });
  }, []);

  const getSubMenus = (parentId) => {
    return submenus.filter((sub) => sub.parentId === String(parentId));
  };

  const filteredMenus = menus.filter(menu => {
    if (menu.url === "#viewInventorySHG") {
      return userRole === "ROLE_SHG";
    }

    // District/Block hide-list is for DEPARTMENT geo users only.
    // Warehouse users often have District/Block demography via office — do not strip their API menus.
    const isWarehouse = typeof userRole === "string" && userRole.includes("WAREHOUSE");
    if (!isWarehouse && (demographyType === "District" || demographyType === "Block")) {
      if (MENUS.includes(menu.name)) {
        return false;
      }
      if (demographyType === "Block" && menu.id === 7) {
        return false;
      }
    }

    return true;
  });

  // Convert "#someRoute" → "/admin/someRoute" and navigate via React Router
  const goTo = (url) => {
    const route = url.replace("#", "/admin/");
    navigate(route);
  };

  return (
    <>
      {/* Mobile toggle button */}
      <div className="sidebar-toggle d-lg-none">
        <button
          className="btn btn-sm btn-outline-pink d-flex align-items-center"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          {isSidebarOpen ? <FaTimes size={18} /> : <FaBars size={18} />}
          <span className="ms-2 fw-semibold">Menu</span>
        </button>
      </div>

      {/* Sidebar */}
      <div className={`sidebar ${isSidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-header">
          <h5 className="fw-bold text-center mb-0">{orgDisplayName}</h5>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" variant="secondary" />
          </div>
        ) : (
          <Nav className="flex-column">
            <div className="sidebar-item"></div>
            {filteredMenus.map((menu) => {
              const subList = getSubMenus(menu.id);
              const hasSubmenu = subList.length > 0;

              return (
                <div className="sidebar-item" key={menu.id}>
                  <div
                    className={`sidebar-link ${openMenu === menu.id ? "active" : ""}`}
                    onClick={() =>
                      hasSubmenu ? toggleMenu(menu.id) : goTo(menu.url)
                    }
                  >
                    <span>{menu.name}</span>
                    {hasSubmenu && (
                      <FaAngleRight
                        size={14}
                        style={{
                          marginLeft: "auto",
                          transition: "transform 0.3s ease",
                          transform: openMenu === menu.id ? "rotate(90deg)" : "rotate(0deg)",
                        }}
                      />
                    )}
                  </div>
                  {hasSubmenu && (
                    <Collapse in={openMenu === menu.id}>
                      <div className="submenu">
                        {subList.map((sub) => (
                          <Nav.Link
                            key={sub.id}
                            className="submenu-link"
                            onClick={() => goTo(sub.url)}
                          >
                            <span className="submenu-text">{sub.name}</span>
                          </Nav.Link>
                        ))}
                      </div>
                    </Collapse>
                  )}
                </div>
              );
            })}
          </Nav>
        )}
      </div>
    </>
  );
};

export default Sidebar;
