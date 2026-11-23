import { create } from "zustand";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin";
}

interface AdminAuthState {
  user: AdminUser | null;
  ready: boolean;
  setAuth: (user: AdminUser) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

let adminRevision = 0;

export const useAdminAuthStore = create<AdminAuthState>((set, get) => ({
  user: null,
  ready: false,

  setAuth: (user: AdminUser) => {
    adminRevision++;
    set({ user, ready: true });
  },

  refresh: async () => {
    const current = ++adminRevision;
    try {
      const response = await fetch("/api/admin/session", { cache: "no-store" });
      if (!response.ok) throw new Error("Admin session unavailable");
      const { user } = await response.json();
      if (current !== adminRevision) return;
      set({ user: user?.role === "admin" ? user : null, ready: true });
    } catch {
      if (current !== adminRevision) return;
      set({ ready: true });
    }
  },

  logout: async () => {
    adminRevision++;
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // Ignore network errors during sign-out
    }
    set({ user: null, ready: true });
    if (typeof window !== "undefined") {
      window.location.assign("/admin-login");
    }
  },
}));
