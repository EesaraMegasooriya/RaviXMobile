import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function sync(event) {
      if (event.type === "storage" && event.key !== "ravix-theme" && event.key !== null) return;
      let saved;
      try { saved = localStorage.getItem("ravix-theme"); } catch { /* Storage may be disabled. */ }
      setTheme(saved === "light" || saved === "dark" ? saved : media.matches ? "dark" : "light");
    }
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#05080B" : "#f5f8fb");
  }, [theme]);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("ravix-theme", next); } catch { /* Keep working without persistence. */ }
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-accent hover:bg-raised"
    >
      {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
