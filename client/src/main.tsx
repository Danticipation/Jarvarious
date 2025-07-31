import React from "react";
import ReactDOM from "react-dom/client";
import { StrictMode } from "react";
import CommandCenter from "./components/CommandCenter";
import "./index.css";

const root = document.getElementById("root") as HTMLElement;

ReactDOM.createRoot(root).render(
  <StrictMode>
    <CommandCenter />
  </StrictMode>
);