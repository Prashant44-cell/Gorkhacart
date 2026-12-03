"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "./ThemeProvider";
import { getSystemPrefersDark, resolveTheme } from "@/lib/theme";

const OPTIONS: ReadonlyArray<{ mode: ThemeMode; label: string; Icon: typeof Sun }> = [
  { mode: "light", label: "Light", Icon: Sun },
  { mode: "dark", label: "Dark", Icon: Moon },
  { mode: "system", label: "System", Icon: Monitor },
];

export function ThemeSelector({ compact = false }: { compact?: boolean }) {
  const { mode, setMode } = useTheme();
  const [announcement, setAnnouncement] = useState("");
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectMode = (option: ThemeMode, label: string) => {
    const resolved = resolveTheme(option, getSystemPrefersDark());
    setMode(option);
    if (option === "system") {
      setAnnouncement(`Theme switched to System preference (${resolved})`);
    } else {
      setAnnouncement(`Theme switched to ${label} mode`);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % OPTIONS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + OPTIONS.length) % OPTIONS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = OPTIONS.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const targetOption = OPTIONS[nextIndex];
    buttonRefs.current[nextIndex]?.focus();
    selectMode(targetOption.mode, targetOption.label);
  };

  const activeIndex = Math.max(
    0,
    OPTIONS.findIndex((o) => o.mode === mode)
  );

  return (
    <div
      className="relative inline-grid grid-cols-3 items-center rounded-xl border border-border-default bg-surface-secondary p-1 shadow-2xs select-none"
      role="group"
      aria-label="Theme preference"
    >
      {/* Single sliding active card box transitioning smoothly across segments */}
      <span
        aria-hidden="true"
        data-testid="theme-selector-slider"
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-lg bg-surface-primary border border-border-default shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{
          width: "calc((100% - 0.5rem) / 3)",
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />

      {OPTIONS.map(({ mode: option, label, Icon }, index) => {
        const isActive = mode === option;
        const iconTone = isActive
          ? option === "light"
            ? "text-text-accent"
            : "text-text-info"
          : "text-text-muted";

        return (
          <button
            key={option}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            onClick={() => selectMode(option, label)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            aria-pressed={isActive}
            aria-label={`${label} theme`}
            title={`${label} theme`}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs whitespace-nowrap transition-colors duration-200 ${
              compact ? "px-2" : "px-2.5 sm:px-3"
            } ${
              isActive
                ? "text-text-primary font-semibold"
                : "text-text-secondary hover:text-text-primary font-medium"
            }`}
          >
            <Icon size={14} className={`shrink-0 transition-colors duration-200 ${iconTone}`} aria-hidden="true" />
            <span className={compact ? "sr-only" : "hidden lg:inline"}>{label}</span>
          </button>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
