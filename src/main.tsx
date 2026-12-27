import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/jost";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource/paytone-one";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./index.css";
import "./phone.css";

// Safari on an iPhone enlarges the page when a small field is tapped, and leaves it so. This stops that and still lets two fingers zoom.
if (/iPhone|iPod/.test(navigator.userAgent)) document.querySelector("meta[name=viewport]")?.setAttribute("content", "width=device-width, initial-scale=1.0, maximum-scale=1.0");

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

if (import.meta.env.DEV) {
  // Debug handle for the dev console; stripped from production builds.
  import("./store/app").then((m) => ((window as unknown as { __app: unknown }).__app = m.useApp));
  import("./store/timer").then((m) => ((window as unknown as { __timer: unknown }).__timer = m.useTimer));
}
