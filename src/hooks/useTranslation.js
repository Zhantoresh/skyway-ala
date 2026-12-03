import { useCallback } from "react";
import { useSelector } from "react-redux";
import { translate } from "../i18n/index.js";
import { selectLanguage } from "../store/settingsSlice.js";

// { t, language } — t(key, params) in the language chosen in settings
export function useTranslation() {
  const language = useSelector(selectLanguage);
  const t = useCallback((key, params) => translate(language, key, params), [language]);
  return { t, language };
}
