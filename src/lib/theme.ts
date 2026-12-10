/**
 * Light and dark are the same palette with the surfaces and the text swapped,
 * so the choice is one class on <html>. The preference is remembered, and the
 * system setting is used until the customer picks one.
 */
export type ThemeChoice = "light" | "dark" | "system";

const STORAGE_KEY = "e-store-theme";

export function readTheme(): ThemeChoice {
  if (typeof window === "undefined") {
    return "system";
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);

  return stored === "light" || stored === "dark" ? stored : "system";
}

export function systemPrefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches === true
  );
}

/** Which theme a choice actually shows right now. */
export function resolveTheme(choice: ThemeChoice): "light" | "dark" {
  if (choice === "system") {
    return systemPrefersDark() ? "dark" : "light";
  }

  return choice;
}

export function applyTheme(choice: ThemeChoice): void {
  const resolved = resolveTheme(choice);

  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
  // The browser chrome on a phone follows the page.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", resolved === "dark" ? "#0c0f11" : "#0b0b0b");
}

export function saveTheme(choice: ThemeChoice): void {
  window.localStorage.setItem(STORAGE_KEY, choice);
  applyTheme(choice);
}

export function clearTheme(): void {
  window.localStorage.removeItem(STORAGE_KEY);
  applyTheme("system");
}
