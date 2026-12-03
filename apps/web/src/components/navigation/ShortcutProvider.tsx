"use client";

import React, { useState, useCallback, useMemo, useEffect, useRef, type ReactNode } from "react";
import { X, Command, Keyboard } from "lucide-react";
import {
  ShortcutContext,
  type ShortcutDefinition,
  isTypingInInput,
  isApplePlatform,
} from "@/hooks/useKeyboardShortcut";

export interface ShortcutProviderProps {
  children: ReactNode;
}

/**
 * Format combo string into user-friendly kbd keys.
 */
function formatComboKeys(comboStr: string, isMac: boolean): string[] {
  const parts = comboStr.split("+").map((p) => p.trim());
  return parts.map((part) => {
    const lower = part.toLowerCase();
    if (lower === "mod" || lower === "cmdorctrl") {
      return isMac ? "⌘" : "Ctrl";
    }
    if (lower === "meta" || lower === "cmd") {
      return isMac ? "⌘" : "Win";
    }
    if (lower === "ctrl" || lower === "control") {
      return isMac ? "⌃" : "Ctrl";
    }
    if (lower === "shift") {
      return isMac ? "⇧" : "Shift";
    }
    if (lower === "alt" || lower === "option") {
      return isMac ? "⌥" : "Alt";
    }
    if (lower === "escape" || lower === "esc") {
      return "Esc";
    }
    if (lower === "enter" || lower === "return") {
      return "↵ Enter";
    }
    if (lower === "/") {
      return "/";
    }
    if (lower === "?") {
      return "?";
    }
    return part.toUpperCase();
  });
}

const DEFAULT_SHORTCUTS: ShortcutDefinition[] = [
  {
    combo: "mod+k",
    description: "Open Global Command Palette",
    category: "Navigation",
  },
  {
    combo: "/",
    description: "Focus Search Bar",
    category: "Navigation",
  },
  {
    combo: "?",
    description: "Show Keyboard Shortcuts Cheat Sheet",
    category: "General",
  },
  {
    combo: "escape",
    description: "Close active modal, palette, or drawer",
    category: "General",
    allowInInputs: true,
  },
];

/**
 * Global Keyboard Shortcut Provider and Cheat-Sheet Modal.
 */
export function ShortcutProvider({ children }: ShortcutProviderProps) {
  const dynamicShortcutsRef = useRef<Map<string, ShortcutDefinition>>(new Map());
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(isApplePlatform());
  }, []);

  const registerShortcut = useCallback((shortcut: ShortcutDefinition) => {
    const key = `${shortcut.combo || shortcut.key || ""}:${shortcut.description}`;
    dynamicShortcutsRef.current.set(key, shortcut);

    return () => {
      dynamicShortcutsRef.current.delete(key);
    };
  }, []);

  const openCheatSheet = useCallback(() => setIsCheatSheetOpen(true), []);
  const closeCheatSheet = useCallback(() => setIsCheatSheetOpen(false), []);
  const toggleCheatSheet = useCallback(
    () => setIsCheatSheetOpen((prev) => !prev),
    []
  );

  // Global '?' and 'Escape' listener for cheat-sheet modal
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCheatSheetOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeCheatSheet();
        }
        return;
      }

      if (isTypingInInput(e.target)) return;

      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        openCheatSheet();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCheatSheetOpen, closeCheatSheet, openCheatSheet]);

  const allShortcuts = useMemo(() => {
    return [...DEFAULT_SHORTCUTS, ...Array.from(dynamicShortcutsRef.current.values())];
  }, [isCheatSheetOpen]);

  const contextValue = useMemo(
    () => ({
      shortcuts: allShortcuts,
      registerShortcut,
      isCheatSheetOpen,
      toggleCheatSheet,
      openCheatSheet,
      closeCheatSheet,
    }),
    [
      allShortcuts,
      registerShortcut,
      isCheatSheetOpen,
      toggleCheatSheet,
      openCheatSheet,
      closeCheatSheet,
    ]
  );

  // Group shortcuts by category
  const groupedShortcuts = useMemo(() => {
    const groups: Record<string, ShortcutDefinition[]> = {
      Navigation: [],
      Actions: [],
      Editing: [],
      General: [],
    };

    for (const sc of allShortcuts) {
      const cat = sc.category || "General";
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(sc);
    }

    return groups;
  }, [allShortcuts]);

  return (
    <ShortcutContext.Provider value={contextValue}>
      {children}

      {isCheatSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-dialog-title"
          style={{ backgroundColor: "var(--surface-overlay)" }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCheatSheet();
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-surface-elevated text-text-primary shadow-2xl border border-border-default">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4 bg-surface-secondary">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-warning-soft text-text-warning border border-border-default">
                  <Keyboard className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="shortcuts-dialog-title"
                    className="text-base font-bold text-text-primary"
                  >
                    Keyboard Shortcuts
                  </h2>
                  <p className="text-xs font-medium text-text-warning">
                    किबोर्ड सर्टकटहरू
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeCheatSheet}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-primary hover:text-text-primary transition-colors cursor-pointer"
                aria-label="Close keyboard shortcuts dialog"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="max-h-[60vh] overflow-y-auto p-6 space-y-6">
              {Object.entries(groupedShortcuts).map(
                ([category, items]) =>
                  items.length > 0 && (
                    <div key={category} className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                        {category}
                      </h3>
                      <div className="divide-y divide-border-subtle rounded-xl border border-border-default bg-surface-secondary">
                        {items.map((item, idx) => {
                          const keys = formatComboKeys(
                            item.combo || item.key || "",
                            isMac
                          );
                          return (
                            <div
                              key={idx}
                              className="flex items-center justify-between px-4 py-2.5 text-sm"
                            >
                              <span className="text-text-primary font-medium">
                                {item.description}
                              </span>
                              <div className="flex items-center gap-1">
                                {keys.map((k, kIdx) => (
                                  <kbd
                                    key={kIdx}
                                    className="min-w-6 text-center inline-flex items-center justify-center rounded-md border border-border-default bg-surface-primary px-2 py-0.5 text-xs font-semibold text-text-primary shadow-2xs font-mono"
                                  >
                                    {k === "⌘" ? (
                                      <Command className="h-3 w-3 inline" aria-hidden="true" />
                                    ) : (
                                      k
                                    )}
                                  </kbd>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-border-subtle bg-surface-secondary px-6 py-3 text-xs text-text-secondary">
              <span>
                Tip: Press{" "}
                <kbd className="rounded border border-border-default bg-surface-primary px-1.5 py-0.5 font-mono text-text-primary font-semibold shadow-2xs">
                  ?
                </kbd>{" "}
                anytime to display this cheat sheet.
              </span>
              <button
                type="button"
                onClick={closeCheatSheet}
                className="rounded-lg bg-surface-primary border border-border-default px-3 py-1 font-medium text-text-primary hover:bg-surface-elevated transition-colors cursor-pointer"
              >
                Close / बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </ShortcutContext.Provider>
  );
}
