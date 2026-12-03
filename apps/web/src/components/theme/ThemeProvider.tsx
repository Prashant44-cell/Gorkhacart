"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_THEME_MODE,
  THEME_STORAGE_KEY,
  applyResolvedThemeToRoot,
  getSystemPrefersDark,
  parseThemeMode,
  readStoredThemeMode,
  resolveAndApplyTheme,
  resolveTheme,
  subscribeToSystemThemeChange,
  writeStoredThemeMode,
  type ResolvedTheme,
  type ThemeMode,
} from "@/lib/theme";

export { THEME_STORAGE_KEY } from "@/lib/theme";
export type { ResolvedTheme, ThemeMode } from "@/lib/theme";

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  mounted: boolean;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: DEFAULT_THEME_MODE,
  resolvedTheme: "light",
  mounted: false,
  setMode: () => { },
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Keep initial SSR & client hydration identical to prevent React hydration mismatch.
  // ThemeBootstrapScript in <head> sets root classes/data-theme before first paint.
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_THEME_MODE);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);

  const triggerSmoothTransition = useCallback(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const root = document.documentElement;
    root.classList.add("theme-transition");
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      root.classList.remove("theme-transition");
      transitionTimerRef.current = null;
    }, 220);
  }, []);

  // Hydrate persisted mode safely after mount.
  useEffect(() => {
    const stored = readStoredThemeMode();
    setModeState(stored);
    setResolvedTheme(resolveAndApplyTheme(stored));
    setMounted(true);

    return () => {
      if (transitionTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  // Apply resolved palette whenever mode updates, and listen to OS changes ONLY in "system" mode.
  useEffect(() => {
    if (!mounted) return;

    setResolvedTheme(resolveAndApplyTheme(mode));

    if (mode !== "system") {
      return;
    }

    return subscribeToSystemThemeChange((prefersDark) => {
      triggerSmoothTransition();
      const nextResolved = resolveTheme("system", prefersDark);
      applyResolvedThemeToRoot(nextResolved);
      setResolvedTheme(nextResolved);
    });
  }, [mode, mounted, triggerSmoothTransition]);

  // Synchronize explicit mode changes across tabs/windows without refresh.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const nextMode = parseThemeMode(event.newValue);
      triggerSmoothTransition();
      setModeState(nextMode);
      setResolvedTheme(resolveTheme(nextMode, getSystemPrefersDark()));
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [triggerSmoothTransition]);

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      const normalized = parseThemeMode(nextMode);
      triggerSmoothTransition();
      writeStoredThemeMode(normalized);
      setModeState(normalized);
      setResolvedTheme(resolveAndApplyTheme(normalized));
    },
    [triggerSmoothTransition],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, resolvedTheme, mounted, setMode }),
    [mode, resolvedTheme, mounted, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
