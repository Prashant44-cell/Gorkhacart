import { create } from "zustand";

export interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: "Storefront" | "Customer" | "Admin" | "Recent" | "Catalog";
  iconName?: string;
  action?: () => void;
  href?: string;
  adminOnly?: boolean;
  keywords?: string[];
}

interface CommandPaletteState {
  isOpen: boolean;
  query: string;
  recentCommands: CommandItem[];
  open: () => void;
  close: () => void;
  toggle: () => void;
  setQuery: (query: string) => void;
  addRecentCommand: (command: CommandItem) => void;
  clearRecentCommands: () => void;
}

const STORAGE_KEY = "gk_recent_commands";
const MAX_RECENT_ITEMS = 5;

function loadRecentFromStorage(): CommandItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, MAX_RECENT_ITEMS);
    }
  } catch {
    // Ignore JSON parse errors or localStorage quota issues
  }
  return [];
}

function saveRecentToStorage(items: CommandItem[]) {
  if (typeof window === "undefined") return;
  try {
    // Exclude action function references when serializing to localStorage
    const serializable = items.slice(0, MAX_RECENT_ITEMS).map(({ action, ...rest }) => rest);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore localStorage errors
  }
}

export const useCommandPaletteStore = create<CommandPaletteState>((set, get) => ({
  isOpen: false,
  query: "",
  recentCommands: loadRecentFromStorage(),
  open: () => set({ isOpen: true, query: "" }),
  close: () => set({ isOpen: false, query: "" }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen, query: "" })),
  setQuery: (query) => set({ query }),
  addRecentCommand: (command) => {
    const current = get().recentCommands;
    const filtered = current.filter((item) => item.id !== command.id);
    const updated = [
      {
        ...command,
        category: "Recent" as const,
      },
      ...filtered,
    ].slice(0, MAX_RECENT_ITEMS);

    set({ recentCommands: updated });
    saveRecentToStorage(updated);
  },
  clearRecentCommands: () => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
    }
    set({ recentCommands: [] });
  },
}));
