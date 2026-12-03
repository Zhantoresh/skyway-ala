import { useTranslation } from "../../hooks/useTranslation.js";
import { downloadIcs, googleCalendarUrl } from "../../services/calendar.js";
import Icon from "../ui/Icon.jsx";

// "Add to Google Calendar" + ".ics" for any event built by services/calendar.js
export default function CalendarButtons({ event }) {
  const { t } = useTranslation();
  return (
    <span className="cal-buttons">
      <a className="btn btn--ghost" href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">
        <Icon name="calendar" size={18} /> {t("calendar.google")}
      </a>
      <button type="button" className="btn btn--ghost" onClick={() => downloadIcs([event], `${event.id}.ics`)}>
        <Icon name="download" size={18} /> .ics
      </button>
    </span>
  );
}
