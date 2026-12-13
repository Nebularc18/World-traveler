import { useState } from "react";
import { useAtlas } from "./useAtlas";
export function useDestinationGoal(total: number) {
  const { book, save: update, state } = useAtlas();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save(goal: number | null) {
    setSaving(true);
    try {
      await update((current) => ({ ...current, goal }));
      setError("");
      return true;
    } catch {
      setError("Couldn’t save your goal. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }
  return {
    goal: book.goal && book.goal <= total ? book.goal : null,
    save,
    saving,
    error: state === "error" ? "Couldn’t load your library." : error,
  };
}
