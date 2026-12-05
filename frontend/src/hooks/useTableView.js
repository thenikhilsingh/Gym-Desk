import { useEffect, useState } from "react";

export default function useTableView(storageKey) {
  const [view, setView] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey) === "cards"
        ? "cards"
        : "table";
    } catch (error) {
      console.error("Unable to read the saved table view preference.", error);
      return "table";
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, view);
    } catch (error) {
      console.error("Unable to save the table view preference.", error);
    }
  }, [storageKey, view]);

  return [view, setView];
}
