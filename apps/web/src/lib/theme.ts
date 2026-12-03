export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "gk_theme_preference";
export const DEFAULT_THEME_MODE: ThemeMode = "system";

/**
 * Normalizes any persisted or external value to one of the three supported modes.
 * Unrecognized or corrupted values always fall back to "system".
 */
export function parseThemeMode(value: unknown): ThemeMode {
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }
  return DEFAULT_THEME_MODE;
}

/**
 * Safely checks whether the operating system currently prefers dark color scheme.
 */
export function getSystemPrefersDark(win?: Window): boolean {
  const target = win ?? (typeof window !== "undefined" ? window : undefined);
  if (!target || typeof target.matchMedia !== "function") {
    return false;
  }
  try {
    return target.matchMedia("(prefers-color-scheme: dark)").matches === true;
  } catch {
    return false;
  }
}

/**
 * Resolves a ThemeMode ("light" | "dark" | "system") into a concrete palette ("light" | "dark").
 */
export function resolveTheme(mode: ThemeMode, systemPrefersDark: boolean): ResolvedTheme {
  if (mode === "light") return "light";
  if (mode === "dark") return "dark";
  return systemPrefersDark ? "dark" : "light";
}

/**
 * Reads the persisted theme preference without throwing in restricted storage environments.
 */
export function readStoredThemeMode(storage?: Pick<Storage, "getItem"> | null): ThemeMode {
  try {
    const store =
      storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    if (!store) return DEFAULT_THEME_MODE;
    return parseThemeMode(store.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

/**
 * Persists the user's explicit theme mode safely without throwing in private/blocked storage.
 */
export function writeStoredThemeMode(
  mode: ThemeMode,
  storage?: Pick<Storage, "setItem"> | null,
): boolean {
  try {
    const store =
      storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    if (!store) return false;
    store.setItem(THEME_STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

/**
 * Applies the resolved theme consistently to <html> so attribute selectors,
 * Tailwind `.dark` variants, and browser native controls stay synchronized.
 */
export function applyResolvedThemeToRoot(resolved: ResolvedTheme, doc?: Document): void {
  const targetDoc = doc ?? (typeof document !== "undefined" ? document : undefined);
  if (!targetDoc) return;
  const root = targetDoc.documentElement;
  if (!root) return;

  root.dataset.theme = resolved;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

/**
 * Resolves and applies the requested ThemeMode immediately to the document root.
 */
export function resolveAndApplyTheme(
  mode: ThemeMode,
  options?: { doc?: Document; win?: Window },
): ResolvedTheme {
  const resolved = resolveTheme(mode, getSystemPrefersDark(options?.win));
  applyResolvedThemeToRoot(resolved, options?.doc);
  return resolved;
}

/**
 * Subscribes to OS color-scheme changes with fallback for legacy MediaQueryList APIs.
 */
export function subscribeToSystemThemeChange(
  onChange: (systemPrefersDark: boolean) => void,
  win?: Window,
): () => void {
  const target = win ?? (typeof window !== "undefined" ? window : undefined);
  if (!target || typeof target.matchMedia !== "function") {
    return () => {};
  }

  let media: MediaQueryList;
  try {
    media = target.matchMedia("(prefers-color-scheme: dark)");
  } catch {
    return () => {};
  }

  const listener = (event?: MediaQueryListEvent) => {
    const prefersDark =
      typeof event?.matches === "boolean" ? event.matches : media.matches === true;
    onChange(prefersDark);
  };

  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }

  const legacyMedia = media as MediaQueryList & {
    addListener?: (cb: (event: MediaQueryListEvent) => void) => void;
    removeListener?: (cb: (event: MediaQueryListEvent) => void) => void;
  };

  if (typeof legacyMedia.addListener === "function") {
    legacyMedia.addListener(listener);
    return () => legacyMedia.removeListener?.(listener);
  }

  return () => {};
}

/**
 * Generates the synchronous blocking script placed inside <head> to prevent
 * first-paint light flashes and keep SSR/CSR attributes aligned.
 */
export function buildThemeBootstrapScript(): string {
  return `(() => {
  var root = document.documentElement;
  var mode = 'system';
  try {
    var stored = window.localStorage.getItem('${THEME_STORAGE_KEY}');
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      mode = stored;
    }
  } catch (_) {}
  var prefersDark = false;
  try {
    prefersDark = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches === true;
  } catch (_) {}
  var resolved = mode === 'dark' ? 'dark' : mode === 'light' ? 'light' : (prefersDark ? 'dark' : 'light');
  root.dataset.theme = resolved;
  if (resolved === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.style.colorScheme = resolved;
})();`;
}
