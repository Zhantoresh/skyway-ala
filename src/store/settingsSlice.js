import { createSlice } from "@reduxjs/toolkit";
import { detectLanguage, isLanguage } from "../i18n/index.js";

export const THEMES = ["light", "night", "newyear", "neon"];
export const CURRENCIES = ["kzt", "usd", "eur", "rub"];

// Device preferences — saved in localStorage for guests and signed-in passengers alike.
export function createSettings(saved = {}) {
  return {
    language: isLanguage(saved.language) ? saved.language : detectLanguage(),
    theme: THEMES.includes(saved.theme) ? saved.theme : defaultTheme(),
    currency: CURRENCIES.includes(saved.currency) ? saved.currency : "kzt",
    slowNetwork: Boolean(saved.slowNetwork),
    browserNotifications: Boolean(saved.browserNotifications),
    lastSearch: typeof saved.lastSearch === "string" ? saved.lastSearch : "",
  };
}

function defaultTheme() {
  if (typeof window === "undefined") return "light";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "night" : "light";
}

const settingsSlice = createSlice({
  name: "settings",
  initialState: createSettings(),
  reducers: {
    languageChanged: (state, action) => {
      if (isLanguage(action.payload)) state.language = action.payload;
    },
    themeChanged: (state, action) => {
      if (THEMES.includes(action.payload)) state.theme = action.payload;
    },
    currencyChanged: (state, action) => {
      if (CURRENCIES.includes(action.payload)) state.currency = action.payload;
    },
    slowNetworkToggled: (state) => {
      state.slowNetwork = !state.slowNetwork;
    },
    browserNotificationsChanged: (state, action) => {
      state.browserNotifications = action.payload;
    },
    lastSearchSaved: (state, action) => {
      state.lastSearch = action.payload;
    },
    // settings changed in another tab of the app (storage event) → take them here too
    settingsSynced: (_state, action) => createSettings(action.payload),
  },
});

export const { languageChanged, themeChanged, currencyChanged, slowNetworkToggled, browserNotificationsChanged, lastSearchSaved, settingsSynced } =
  settingsSlice.actions;
export default settingsSlice.reducer;
export const selectSettings = (state) => state.settings;
export const selectLanguage = (state) => state.settings.language;