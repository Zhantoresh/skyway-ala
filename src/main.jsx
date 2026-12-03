import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router";
import "@fontsource/golos-text/cyrillic-400.css";
import "@fontsource/golos-text/cyrillic-ext-400.css";
import "@fontsource/golos-text/latin-400.css";
import "@fontsource/golos-text/cyrillic-500.css";
import "@fontsource/golos-text/cyrillic-ext-500.css";
import "@fontsource/golos-text/latin-500.css";
import "@fontsource/golos-text/cyrillic-700.css";
import "@fontsource/golos-text/cyrillic-ext-700.css";
import "@fontsource/golos-text/latin-700.css";
import "@fontsource/martian-mono/cyrillic-500.css";
import "@fontsource/martian-mono/cyrillic-ext-500.css";
import "@fontsource/martian-mono/latin-500.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/pages.css";
import { router } from "./router.jsx";
import AuthProvider from "./context/AuthProvider.jsx";
import { initInstallPrompt } from "./services/install.js";
import { registerServiceWorker } from "./services/serviceWorker.js";
import { store } from "./store/index.js";

// theme before the first paint (no flash of the light theme at night)
document.documentElement.dataset.theme = store.getState().settings.theme;

initInstallPrompt();
registerServiceWorker();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </Provider>
  </StrictMode>,
);
