import { useFavorites } from "../../hooks/useFavorites.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import Icon from "../ui/Icon.jsx";

export default function FavoriteButton({ flight, withLabel = false }) {
  const { isFavorite, toggle } = useFavorites();
  const { t } = useTranslation();
  const saved = isFavorite(flight.id);
  const label = saved ? t("favorites.remove") : t("favorites.add");
  return (
    <button
      type="button"
      className={`fav ${saved ? "is-saved" : ""} ${withLabel ? "btn btn--ghost" : "btn btn--ghost btn--icon"}`}
      aria-pressed={saved}
      aria-label={withLabel ? undefined : label}
      title={label}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle(flight);
      }}
    >
      <Icon name="star" filled={saved} />
      {withLabel && <span>{saved ? t("favorites.saved") : t("favorites.save")}</span>}
    </button>
  );
}
