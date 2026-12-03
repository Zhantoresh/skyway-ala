import { useEffect } from "react";

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — SkyWay ALA` : "SkyWay ALA";
  }, [title]);
}
