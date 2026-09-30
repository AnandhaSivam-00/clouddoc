
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyTheme, getCurrentTheme } from "./styles/theme.ts";
// import App from "./dashboards/dashboards.tsx";

  // Apply theme IMMEDIATELY before anything else
  const currentTheme = getCurrentTheme();
  applyTheme(currentTheme);

  const rootElement = document.getElementById("root");
  if(!rootElement) {
    console.error("❌ Root element not found!");
  } 
  else {
    const root = createRoot(rootElement);
    root.render(<App />);
  }
  