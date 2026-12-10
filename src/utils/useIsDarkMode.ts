import { useEffect, useState } from "react";

export function useIsDarkMode(): boolean {
  const readDark = () =>
    typeof document !== "undefined" &&
    (document.documentElement.classList.contains("dark") ||
      document.documentElement.getAttribute("data-theme") === "dark");

  const [isDark, setIsDark] = useState<boolean>(readDark);

  useEffect(() => {
    setIsDark(readDark());
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      setIsDark(readDark());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  return isDark;
}
