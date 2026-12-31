import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider, CssBaseline } from "@mui/material";
import theme from "./theme/theme.js";
import App from "./App.jsx";
import AuthProvider from "./auth/AuthProvider.jsx";
import CartProvider from "./cart/CartProvider.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider><CartProvider><App /></CartProvider></AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
