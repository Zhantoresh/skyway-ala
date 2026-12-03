import { useTranslation } from "../../hooks/useTranslation.js";

const TONE = { scheduled: "neutral", checkin: "info", boarding: "go", final: "stop", delayed: "wait", departed: "neutral", landed: "neutral", cancelled: "stop" };

export default function StatusBadge({ status, delayMin = 0 }) {
  const { t } = useTranslation();
  return (
    <span className={`status status--${TONE[status] ?? "neutral"}`}>
      {t(`status.${status}`)}
      {status === "delayed" && delayMin > 0 && <span className="status__extra"> +{delayMin}′</span>}
    </span>
  );
}
