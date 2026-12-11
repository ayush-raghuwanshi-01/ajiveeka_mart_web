// src/layout/Layout.js
import React from "react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { sanitizeText } from "../utils/security";

function Layout({ children , showNavBar = true }) {
  return (
    <div className="pink-theme">
      {/* Accessibility link */}
      <a href="#main-content" className="visually-hidden-focusable">
        Skip to main content
      </a>

      {showNavBar && <NavBar />}

      {/* Page-specific content */}
      <main id="main-content" className="container-fluid p-0">
        {children}
      </main>
          <Footer />
    </div>
  );
}

export default Layout;
