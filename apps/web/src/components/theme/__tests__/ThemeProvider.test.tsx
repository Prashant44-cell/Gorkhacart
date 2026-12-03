import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildThemeBootstrapScript,
  parseThemeMode,
  readStoredThemeMode,
  resolveTheme,
  writeStoredThemeMode,
} from "@/lib/theme";
import { ThemeBootstrapScript } from "../ThemeBootstrapScript";
import { ThemeProvider, THEME_STORAGE_KEY, useTheme } from "../ThemeProvider";

function Probe() {
  const { mode, resolvedTheme, mounted, setMode } = useTheme();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <span data-testid="mounted">{String(mounted)}</span>
      <button type="button" onClick={() => setMode("light")}>light</button>
      <button type="button" onClick={() => setMode("dark")}>dark</button>
      <button type="button" onClick={() => setMode("system")}>system</button>
    </div>
  );
}

describe("theme resolver & storage helpers", () => {
  it("parses valid modes and safely falls back to system for invalid inputs", () => {
    expect(parseThemeMode("light")).toBe("light");
    expect(parseThemeMode("dark")).toBe("dark");
    expect(parseThemeMode("system")).toBe("system");
    expect(parseThemeMode("DARK")).toBe("system");
    expect(parseThemeMode("invalid")).toBe("system");
    expect(parseThemeMode(null)).toBe("system");
    expect(parseThemeMode(undefined)).toBe("system");
    expect(parseThemeMode(123)).toBe("system");
  });

  it("resolves theme modes deterministically against system preference", () => {
    expect(resolveTheme("light", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("dark", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
  });

  it("handles blocked or throwing storage gracefully without crashing", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(readStoredThemeMode(throwingStorage)).toBe("system");
    expect(writeStoredThemeMode("dark", throwingStorage)).toBe(false);
  });
});

describe("ThemeProvider & ThemeBootstrapScript", () => {
  let listeners: Set<(event: { matches: boolean }) => void>;
  let systemMatches = false;

  beforeEach(() => {
    localStorage.clear();
    listeners = new Set();
    systemMatches = false;
    document.documentElement.dataset.theme = "";
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";

    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        get matches() {
          return systemMatches;
        },
        media: "(prefers-color-scheme: dark)",
        addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => {
          listeners.add(listener);
        },
        removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) => {
          listeners.delete(listener);
        },
      }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const emitOsChange = (nextDark: boolean) => {
    systemMatches = nextDark;
    for (const listener of listeners) {
      listener({ matches: nextDark });
    }
  };

  it("defaults to system mode, follows initial OS dark preference, and persists explicit changes", () => {
    systemMatches = true;
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );

    expect(screen.getByTestId("mode").textContent).toBe("system");
    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: "light" }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: "dark" }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("restores saved preference on mount and ignores corrupted stored values", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    const { unmount } = render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("mode").textContent).toBe("dark");
    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    unmount();

    localStorage.setItem(THEME_STORAGE_KEY, "neon-purple");
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("mode").textContent).toBe("system");
    expect(screen.getByTestId("resolved").textContent).toBe("light");
  });

  it("listens for OS preference changes ONLY when system mode is active", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "system");
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );

    act(() => emitOsChange(true));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.getByTestId("resolved").textContent).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: "light" }));
    expect(listeners.size).toBe(0);

    act(() => emitOsChange(false));
    expect(document.documentElement.dataset.theme).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: "system" }));
    expect(listeners.size).toBe(1);
    act(() => emitOsChange(true));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("supports legacy MediaQueryList.addListener / removeListener and missing matchMedia", () => {
    let legacyListener: ((event: { matches: boolean }) => void) | undefined;
    const removeListener = vi.fn();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        get matches() {
          return systemMatches;
        },
        addListener: (fn: (event: { matches: boolean }) => void) => {
          legacyListener = fn;
        },
        removeListener,
      }))
    );

    const { unmount } = render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    act(() => {
      systemMatches = true;
      legacyListener?.({ matches: true });
    });
    expect(document.documentElement.dataset.theme).toBe("dark");
    unmount();
    expect(removeListener).toHaveBeenCalledTimes(1);

    vi.stubGlobal("matchMedia", undefined);
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("syncs theme preference across tabs via window storage events", () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("mode").textContent).toBe("system");

    act(() => {
      localStorage.setItem(THEME_STORAGE_KEY, "dark");
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: THEME_STORAGE_KEY,
          newValue: "dark",
        })
      );
    });

    expect(screen.getByTestId("mode").textContent).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "unrelated_key",
          newValue: "light",
        })
      );
    });
    expect(screen.getByTestId("mode").textContent).toBe("dark");
  });

  it("prevents SSR hydration mismatch by keeping server and initial client markup deterministic", () => {
    systemMatches = true;
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    const ssrHtml = renderToString(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(ssrHtml).toContain('data-testid="mode">system<');
    expect(ssrHtml).toContain('data-testid="resolved">light<');
    expect(ssrHtml).toContain('data-testid="mounted">false<');
  });

  it("bootstrap script prevents light flash in dark/system mode even when localStorage throws", () => {
    const runScript = (opts: { stored?: string | null; throwStorage?: boolean; osDark?: boolean }) => {
      const removed: string[] = [];
      const added: string[] = [];
      const root = {
        dataset: {} as Record<string, string>,
        style: { colorScheme: "" },
        classList: {
          add: (c: string) => added.push(c),
          remove: (c: string) => removed.push(c),
        },
      };
      const fakeDoc = { documentElement: root };
      const fakeWin = {
        localStorage: {
          getItem: () => {
            if (opts.throwStorage) throw new Error("SecurityError");
            return opts.stored ?? null;
          },
        },
        matchMedia: () => ({ matches: Boolean(opts.osDark) }),
      };
      const fn = new Function("document", "window", "localStorage", buildThemeBootstrapScript());
      fn(fakeDoc, fakeWin, fakeWin.localStorage);
      return { root, added, removed };
    };

    const storedDark = runScript({ stored: "dark", osDark: false });
    expect(storedDark.root.dataset.theme).toBe("dark");
    expect(storedDark.root.style.colorScheme).toBe("dark");
    expect(storedDark.added).toContain("dark");

    const storedLight = runScript({ stored: "light", osDark: true });
    expect(storedLight.root.dataset.theme).toBe("light");
    expect(storedLight.root.style.colorScheme).toBe("light");
    expect(storedLight.removed).toContain("dark");

    const blockedStorageOsDark = runScript({ throwStorage: true, osDark: true });
    expect(blockedStorageOsDark.root.dataset.theme).toBe("dark");
    expect(blockedStorageOsDark.added).toContain("dark");

    const { container } = render(<ThemeBootstrapScript />);
    const scriptTag = container.querySelector("script");
    expect(scriptTag?.textContent).toContain(THEME_STORAGE_KEY);
  });
});
