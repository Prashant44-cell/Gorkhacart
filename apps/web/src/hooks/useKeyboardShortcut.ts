"use client";

import { useEffect, useRef, useCallback, createContext, useContext } from "react";

/**
 * Definition of a keyboard shortcut.
 */
export interface ShortcutDefinition {
  /** Shortcut key combo, e.g. "mod+k", "mod+s", "escape", "/", "shift+?" */
  combo?: string;
  /** Direct key code or character */
  key?: string;
  /** Explicit modifier flags */
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  /** Action handler invoked when shortcut triggers */
  handler?: (e: KeyboardEvent) => void;
  /** Alias for handler */
  action?: (e: KeyboardEvent) => void;
  /** Human-readable explanation of what the shortcut does */
  description: string;
  /** Category for cheat-sheet grouping */
  category?: "Navigation" | "Actions" | "Editing" | "General";
  /** Whether the shortcut is allowed to fire while typing in an input/textarea (default: false) */
  allowInInputs?: boolean;
  /** Whether to prevent the browser's default behavior (default: true) */
  preventDefault?: boolean;
  /** Whether to stop event propagation (default: true) */
  stopPropagation?: boolean;
  /** Enable/disable shortcut without unmounting (default: true) */
  enabled?: boolean;
}

/**
 * Checks whether the keyboard event originated from an editable text input or child element.
 */
export function isTypingInInput(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false;

  const tagName = target.tagName.toLowerCase();
  if (tagName === "input" || tagName === "textarea" || tagName === "select") {
    return true;
  }

  if (target instanceof HTMLElement && target.isContentEditable) {
    return true;
  }

  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"], [role="searchbox"]'
    )
  );
}

/**
 * Detects whether the current client OS is Apple macOS or iOS.
 */
export function isApplePlatform(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const platform =
    (navigator as unknown as { userAgentData?: { platform?: string } }).userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    "";
  return /Mac|iPhone|iPod|iPad/i.test(platform);
}

/**
 * Normalizes keyboard event and checks whether it satisfies the defined shortcut pattern.
 */
export function matchesShortcut(e: KeyboardEvent, shortcut: ShortcutDefinition): boolean {
  const isMac = isApplePlatform();
  const effectiveKey = (shortcut.combo || shortcut.key || "").trim().toLowerCase();

  if (!effectiveKey) return false;

  const parts = effectiveKey.split("+").map((p) => p.trim());
  const mainKey = parts[parts.length - 1];

  let reqMod = false;
  let reqCtrl = !!shortcut.ctrlKey;
  let reqMeta = !!shortcut.metaKey;
  let reqShift = !!shortcut.shiftKey;
  let reqAlt = !!shortcut.altKey;

  for (let i = 0; i < parts.length - 1; i++) {
    const mod = parts[i];
    if (mod === "mod" || mod === "cmdorctrl") {
      reqMod = true;
    } else if (mod === "ctrl" || mod === "control") {
      reqCtrl = true;
    } else if (mod === "meta" || mod === "cmd" || mod === "command") {
      reqMeta = true;
    } else if (mod === "shift") {
      reqShift = true;
    } else if (mod === "alt" || mod === "option") {
      reqAlt = true;
    }
  }

  // Evaluate platform modifier 'mod'
  if (reqMod) {
    if (isMac) {
      reqMeta = true;
    } else {
      reqCtrl = true;
    }
  }

  // Check modifier requirements
  if (reqCtrl && !e.ctrlKey) return false;
  if (!reqCtrl && !reqMod && e.ctrlKey && !isMac) return false;

  if (reqMeta && !e.metaKey) return false;
  if (!reqMeta && !reqMod && e.metaKey && isMac) return false;

  if (reqShift && !e.shiftKey) return false;
  if (!reqShift && e.shiftKey && mainKey !== "?" && mainKey !== "!") return false;

  if (reqAlt && !e.altKey) return false;
  if (!reqAlt && e.altKey) return false;

  // Match main key
  const eventKey = e.key.toLowerCase();

  if (mainKey === "escape" || mainKey === "esc") {
    return eventKey === "escape";
  }
  if (mainKey === "enter" || mainKey === "return") {
    return eventKey === "enter";
  }
  if (mainKey === "space") {
    return eventKey === " " || eventKey === "spacebar";
  }
  if (mainKey === "?") {
    return eventKey === "?" || (e.shiftKey && eventKey === "/");
  }
  if (mainKey === "/") {
    return eventKey === "/";
  }

  return eventKey === mainKey;
}

/**
 * Context for centralized shortcut registration.
 */
export interface ShortcutContextType {
  shortcuts: ShortcutDefinition[];
  registerShortcut: (shortcut: ShortcutDefinition) => () => void;
  isCheatSheetOpen: boolean;
  toggleCheatSheet: () => void;
  openCheatSheet: () => void;
  closeCheatSheet: () => void;
}

export const ShortcutContext = createContext<ShortcutContextType | null>(null);

/**
 * Hook to attach a global or scoped keyboard shortcut.
 * Enforces input-focus suppression, platform normalization, and central registration.
 */
export function useKeyboardShortcut(shortcut: ShortcutDefinition): void {
  const shortcutRef = useRef(shortcut);
  shortcutRef.current = shortcut;

  const context = useContext(ShortcutContext);
  const registerShortcut = context?.registerShortcut;

  // Register in central registry if context exists
  useEffect(() => {
    if (registerShortcut && shortcut.description) {
      return registerShortcut(shortcut);
    }
    return undefined;
  }, [
    registerShortcut,
    shortcut.combo,
    shortcut.key,
    shortcut.description,
    shortcut.category,
  ]);

  // Window event listener
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const def = shortcutRef.current;
      if (def.enabled === false) return;

      const allowInInputs = def.allowInInputs ?? false;
      if (!allowInInputs && isTypingInInput(e.target)) {
        return;
      }

      if (matchesShortcut(e, def)) {
        if (def.preventDefault !== false) {
          e.preventDefault();
        }
        if (def.stopPropagation !== false) {
          e.stopPropagation();
        }

        const fn = def.handler || def.action;
        if (fn) {
          fn(e);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
