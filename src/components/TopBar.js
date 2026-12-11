import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FaSun, FaMoon } from "react-icons/fa";
import { Dropdown } from "react-bootstrap";

function TopBar() {
  const { t, i18n } = useTranslation(); // <-- destructure t

  const [darkMode, setDarkMode] = useState(localStorage.getItem("theme") === "dark");
  const [fontSize, setFontSize] = useState(16);

  useEffect(() => {
    document.documentElement.removeAttribute("data-theme");
    if (darkMode) {
      document.body.classList.add("bg-dark", "text-light");
    } else {
      document.body.classList.remove("bg-dark", "text-light");
    }
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    document.body.style.fontSize = "";
    document.documentElement.style.fontSize = `${fontSize}px`;
  }, [fontSize]);

  const toggleTheme = () => setDarkMode((prev) => !prev);
  const increaseFont = () => setFontSize((prev) => Math.min(prev + 2, 24));
  const decreaseFont = () => setFontSize((prev) => Math.max(prev - 2, 12));
  const resetFont = () => setFontSize(16);

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    i18n.changeLanguage(lang);
    localStorage.setItem("lang", lang);
  };

  useEffect(() => {
    const savedLang = localStorage.getItem("lang");
    if (savedLang) i18n.changeLanguage(savedLang);
  }, [i18n]);
  const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;
  return (
    <div className="bg-dark-blue text-light py-2 px-3 d-flex flex-wrap justify-content-between align-items-center">
      <div className="d-flex align-items-center mb-2 mb-md-0">
        <a
          href="https://www.india.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-decoration-none text-light d-flex align-items-center"
        >
          <img
            src={`${IMAGE_URL}/images/India_flag_300.png`}
            alt="India Flag"
            style={{ width: "30px", marginRight: "8px" }}
          />
          <span>{t("common.government")}</span>
        </a>
      </div>

      <div className="d-flex flex-wrap align-items-center gap-2">
        <button className="btn btn-sm btn-light" onClick={increaseFont}>
          {t("common.fontMax")}
        </button>
        <button className="btn btn-sm btn-light" onClick={decreaseFont}>
          {t("common.fontMin")}
        </button>
        <button className="btn btn-sm btn-light" onClick={resetFont}>
          {t("common.fontNormal")}
        </button>

        <select
          className="form-select form-select-sm w-auto"
          onChange={handleLanguageChange}
          value={i18n.language}
        >
          <option value="en">English</option>
          <option value="hi">हिंदी</option>
        </select>

        <button className="btn btn-sm btn-light" onClick={toggleTheme}>
          {darkMode ? <FaSun /> : <FaMoon />}
        </button>

        <Dropdown align="end">
          <Dropdown.Toggle variant="light" size="sm" id="dropdown-more">
            More
          </Dropdown.Toggle>

          <Dropdown.Menu>
            <Dropdown.Item href="#main-content">{t("ui.skipToContent")}</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>
    </div>
  );
}

export default TopBar;
