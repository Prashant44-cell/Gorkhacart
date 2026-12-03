import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, THEME_STORAGE_KEY } from "../ThemeProvider";
import { ThemeSelector } from "../ThemeSelector";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton, TableSkeleton } from "@/components/ui/Skeleton";

function parseCssVariables(block: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const re = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(block)) !== null) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

function parseColorRgb(color: string, baseHex = "#111827"): [number, number, number] {
  const trimmed = color.trim();
  if (trimmed.startsWith("#")) {
    const normalized = trimmed.slice(1);
    const full =
      normalized.length === 3
        ? normalized
            .split("")
            .map((c) => c + c)
            .join("")
        : normalized;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ];
  }
  const rgbaMatch = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1]);
    const g = Number(rgbaMatch[2]);
    const b = Number(rgbaMatch[3]);
    const a = rgbaMatch[4] === undefined ? 1 : Number(rgbaMatch[4]);
    const [br, bg, bb] = parseColorRgb(baseHex);
    return [
      r * a + br * (1 - a),
      g * a + bg * (1 - a),
      b * a + bb * (1 - a),
    ];
  }
  throw new Error(`Unsupported color format in contrast test: ${color}`);
}

function relativeLuminance(color: string, baseHex?: string): number {
  const [r8, g8, b8] = parseColorRgb(color, baseHex);
  const channel = (v8: number) => {
    const v = v8 / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r8) + 0.7152 * channel(g8) + 0.0722 * channel(b8);
}

function contrastRatio(fg: string, bg: string, backdrop?: string): number {
  const lumA = relativeLuminance(fg, backdrop);
  const lumB = relativeLuminance(bg, backdrop);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("ThemeSelector interaction, keyboard & accessibility", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = "";
    document.documentElement.classList.remove("dark");
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders Light, Dark, System buttons with proper ARIA state and immediate updates", () => {
    render(
      <ThemeProvider>
        <ThemeSelector />
      </ThemeProvider>
    );

    const group = screen.getByRole("group", { name: /theme preference/i });
    expect(group).toBeTruthy();

    const lightBtn = screen.getByRole("button", { name: /light theme/i });
    const darkBtn = screen.getByRole("button", { name: /dark theme/i });
    const systemBtn = screen.getByRole("button", { name: /system theme/i });

    expect(systemBtn.getAttribute("aria-pressed")).toBe("true");
    expect(lightBtn.getAttribute("aria-pressed")).toBe("false");
    expect(darkBtn.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(darkBtn);
    expect(darkBtn.getAttribute("aria-pressed")).toBe("true");
    expect(systemBtn.getAttribute("aria-pressed")).toBe("false");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(group.textContent).toContain("Theme switched to Dark");
  });

  it("supports Left, Right, Home, and End keyboard navigation across theme options", () => {
    render(
      <ThemeProvider>
        <ThemeSelector />
      </ThemeProvider>
    );

    const lightBtn = screen.getByRole("button", { name: /light theme/i });
    const darkBtn = screen.getByRole("button", { name: /dark theme/i });
    const systemBtn = screen.getByRole("button", { name: /system theme/i });

    fireEvent.keyDown(systemBtn, { key: "ArrowRight" });
    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.dataset.theme).toBe("light");

    fireEvent.keyDown(lightBtn, { key: "ArrowRight" });
    expect(darkBtn.getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.dataset.theme).toBe("dark");

    fireEvent.keyDown(darkBtn, { key: "ArrowLeft" });
    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");

    fireEvent.keyDown(lightBtn, { key: "End" });
    expect(systemBtn.getAttribute("aria-pressed")).toBe("true");

    fireEvent.keyDown(systemBtn, { key: "Home" });
    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("preserves accessible labels in compact mode", () => {
    render(
      <ThemeProvider>
        <ThemeSelector compact />
      </ThemeProvider>
    );
    const darkBtn = screen.getByRole("button", { name: /dark theme/i });
    expect(darkBtn.getAttribute("title")).toContain("Dark");
  });

  it("slides the active indicator box smoothly across Light, Dark, and System slots inside one card", () => {
    render(
      <ThemeProvider>
        <ThemeSelector />
      </ThemeProvider>
    );

    const slider = screen.getByTestId("theme-selector-slider");
    expect(slider.style.transform).toBe("translateX(200%)");

    fireEvent.click(screen.getByRole("button", { name: /light theme/i }));
    expect(slider.style.transform).toBe("translateX(0%)");

    fireEvent.click(screen.getByRole("button", { name: /dark theme/i }));
    expect(slider.style.transform).toBe("translateX(100%)");

    fireEvent.click(screen.getByRole("button", { name: /system theme/i }));
    expect(slider.style.transform).toBe("translateX(200%)");
  });
});

describe("Theme design tokens WCAG 2.2 AA contrast & tokenized UI primitives", () => {
  const cssPath = path.resolve(__dirname, "../../../app/globals.css");
  const css = fs.readFileSync(cssPath, "utf8");
  const lightBlock = css.match(/:root\s*\{([\s\S]*?)\r?\n\}/)?.[1] ?? "";
  const darkBlock = css.match(/html\[data-theme="dark"\]\s*\{([\s\S]*?)\r?\n\}/)?.[1] ?? "";
  const light = parseCssVariables(lightBlock);
  const dark = parseCssVariables(darkBlock);

  it("meets >= 4.5:1 text contrast and >= 3.0:1 UI border/focus contrast in Light and Dark themes", () => {
    expect(light["--surface-primary"]).toBeTruthy();
    expect(dark["--surface-primary"]).toBeTruthy();

    for (const [modeName, tokens] of [
      ["light", light],
      ["dark", dark],
    ] as const) {
      const backdrop = tokens["--surface-primary"];
      const surfaces = ["--surface-page", "--surface-primary", "--surface-secondary", "--surface-elevated"];
      for (const s of surfaces) {
        expect(
          contrastRatio(tokens["--text-primary"], tokens[s], backdrop),
          `${modeName}: --text-primary vs ${s}`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(tokens["--text-secondary"], tokens[s], backdrop),
          `${modeName}: --text-secondary vs ${s}`
        ).toBeGreaterThanOrEqual(4.5);
      }

      expect(
        contrastRatio(tokens["--text-muted"], tokens["--surface-primary"], backdrop),
        `${modeName}: --text-muted vs --surface-primary`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(tokens["--text-primary"], tokens["--input-background"], backdrop),
        `${modeName}: input value contrast`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(tokens["--placeholder-text"], tokens["--input-background"], backdrop),
        `${modeName}: placeholder contrast`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(tokens["--input-border"], tokens["--surface-primary"], backdrop),
        `${modeName}: input border contrast`
      ).toBeGreaterThanOrEqual(3.0);

      expect(
        contrastRatio(tokens["--focus-ring"], tokens["--surface-primary"], backdrop),
        `${modeName}: focus ring contrast`
      ).toBeGreaterThanOrEqual(3.0);

      expect(
        contrastRatio("#FFFFFF", tokens["--accent-primary"], backdrop),
        `${modeName}: primary button text`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(tokens["--text-inverse"], tokens["--accent-info"], backdrop),
        `${modeName}: info action text`
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(tokens["--accent-info"], tokens["--surface-info-soft"], backdrop),
        `${modeName}: info badge`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(tokens["--accent-success"], tokens["--surface-success-soft"], backdrop),
        `${modeName}: success badge`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(tokens["--accent-warning"], tokens["--surface-warning-soft"], backdrop),
        `${modeName}: warning badge`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(tokens["--accent-danger"], tokens["--surface-danger-soft"], backdrop),
        `${modeName}: danger badge`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(tokens["--accent-text"], tokens["--surface-accent-soft"], backdrop),
        `${modeName}: accent badge`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("renders empty, error, and loading skeleton primitives using semantic theme classes", () => {
    const { container } = render(
      <div>
        <EmptyState title="No orders found" description="Try another filter." />
        <ErrorState error="Failed to load catalog" onRetry={() => {}} />
        <Skeleton width="100%" height={20} />
        <TableSkeleton rows={2} columns={3} />
      </div>
    );

    expect(screen.getByText("No orders found")).toBeTruthy();
    expect(screen.getByText("Failed to load catalog")).toBeTruthy();
    expect(screen.getByRole("button", { name: /try again/i })).toBeTruthy();
    expect(container.querySelector(".animate-shimmer")).toBeTruthy();
    expect(container.innerHTML).not.toContain("bg-white");
    expect(container.innerHTML).not.toContain("neutral-");
  });
});
