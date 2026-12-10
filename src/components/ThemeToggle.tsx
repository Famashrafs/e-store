import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import {
  applyTheme,
  readTheme,
  resolveTheme,
  saveTheme,
  systemPrefersDark,
  type ThemeChoice,
} from "../lib/theme";

/**
 * One button that switches between light and dark. It starts from the saved
 * choice, falls back to the system setting, and follows the system while the
 * customer has not picked a side.
 */
export default function ThemeToggle() {
  const [choice, setChoice] = useState<ThemeChoice>(() => readTheme());
  const [dark, setDark] = useState(() => resolveTheme(readTheme()) === "dark");

  useEffect(() => {
    applyTheme(choice);
    setDark(resolveTheme(choice) === "dark");
  }, [choice]);

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");

    if (!query) {
      return;
    }

    function onChange() {
      if (readTheme() === "system") {
        applyTheme("system");
        setDark(systemPrefersDark());
      }
    }

    query.addEventListener("change", onChange);

    return () => query.removeEventListener("change", onChange);
  }, []);

  function toggle() {
    const next: ThemeChoice = dark ? "light" : "dark";

    saveTheme(next);
    setChoice(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      title={dark ? "Light mode" : "Dark mode"}
      className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-ink transition-colors hover:bg-sand hover:text-gold"
    >
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}
