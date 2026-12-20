import { createRoot } from "react-dom/client";
import App from "./app/App";
import { StoreProvider } from "./app/store";
import "./ui/tokens.css";
import "./ui/base.css";
import "./ui/components.css";
import "./features/features.css";

createRoot(document.getElementById("root")!).render(
  <StoreProvider>
    <App />
  </StoreProvider>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
