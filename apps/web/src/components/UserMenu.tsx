"use client";
import { useAuthStore } from "../store/authStore";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";

export default function UserMenu() {
  const { user, logout, toggleAuthPortal } = useAuthStore();
  const router = useRouter();

  if (!user) {
    return (
      <button 
        onClick={() => toggleAuthPortal(true)} 
        className="text-sm font-medium text-text-secondary hover:text-white transition-colors"
      >
        Account
      </button>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <button 
        onClick={() => router.push("/profile")}
        className="flex items-center gap-2 text-sm font-medium text-brand-300 hover:text-brand-200 transition-colors"
      >
        <User size={16} />
        <span>{user.name}</span>
      </button>
      <button
        onClick={() => {
          logout();
          router.push("/");
        }}
        className="text-text-secondary hover:text-accent-rose transition-colors flex items-center gap-1"
        title="Logout"
      >
        <LogOut size={16} />
      </button>
    </div>
  );
}
