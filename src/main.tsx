import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/jost";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource-variable/phudu";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./index.css";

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
