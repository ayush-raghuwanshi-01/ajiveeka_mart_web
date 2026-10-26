// src/index.js
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import "bootstrap/dist/css/bootstrap.min.css";
import App from "./App";
import { store } from "./store/store";

import "./i18n";
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <Provider store={store}>
<BrowserRouter basename={process.env.REACT_APP_BASE_PATH || "/"}>
    <App />
</BrowserRouter>

  </Provider>
);
