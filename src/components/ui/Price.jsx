import { useSelector } from "react-redux";
import { formatMoney } from "../../i18n/format.js";
import { useRates } from "../../hooks/useLiveData.js";
import { useTranslation } from "../../hooks/useTranslation.js";

// A price in tenge, shown in the currency picked in settings (live rates; falls back to KZT).
export default function Price({ amount, className = "", showOriginal = false }) {
  const { language, t } = useTranslation();
  const currency = useSelector((state) => state.settings.currency);
  const { data } = useRates(currency !== "kzt");
  const rate = currency === "kzt" ? 1 : data?.rates?.[currency];
  const shown = rate ? formatMoney(amount * rate, language, rate === 1 ? "kzt" : currency) : formatMoney(amount, language, "kzt");
  return (
    <span className={`price ${className}`} title={rate && rate !== 1 ? t("price.rateNote", { date: data.date }) : undefined}>
      {shown}
      {showOriginal && rate && rate !== 1 && <small className="price__original"> ({formatMoney(amount, language, "kzt")})</small>}
    </span>
  );
}
