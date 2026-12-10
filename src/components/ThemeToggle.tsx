import { useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import type { Lang } from "../lib/model";
import { words } from "../lib/words";

const darkPreference = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void) {
  const preference = window.matchMedia(darkPreference);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

export default function ThemeToggle({ lang }: { lang: Lang }) {
  const systemDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(darkPreference).matches,
    () => false,
  );
  const [override, setOverride] = useState<boolean | null>(null);
  const dark = override ?? systemDark;
  const label = words[dark ? "useLightTheme" : "useDarkTheme"][lang];

  function toggle() {
    document.documentElement.style.colorScheme = dark ? "light" : "dark";
    setOverride(!dark);
  }

  return (
    <button type="button" className="themeToggle" onClick={toggle} aria-label={label} title={label}>
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
