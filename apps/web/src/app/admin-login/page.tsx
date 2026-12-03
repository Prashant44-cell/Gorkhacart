"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { Lock, Mail, ShieldAlert, ArrowRight, Loader2, KeyRound } from "lucide-react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAdminAuthStore((state) => state.setAuth);
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Administrator sign-in failed.");
      setAuth(data.user);
      router.push("/admin");
    } catch (err: any) {
      setError(err?.message || "Invalid administrator credentials.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface-page flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-3 group mb-4">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <Image
                src="/icon.png"
                alt="Gorkhacart Logo"
                width={48}
                height={48}
                className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(41,151,232,0.25)] group-hover:scale-105 transition-transform duration-200"
                priority
              />
            </div>
            <div className="flex flex-col text-left">
              <span className="font-outfit font-extrabold text-2xl md:text-[28px] tracking-tight text-text-primary leading-none">
                Gorkha<span className="text-text-accent">cart</span>
              </span>
              <span className="text-[11px] font-bold text-text-info tracking-wider uppercase bg-surface-primary px-1.5 py-0.5 rounded border border-border-default mt-1 shadow-2xs inline-flex items-center gap-1 w-fit">
                <span aria-hidden="true">🇳🇵</span> Admin Portal
              </span>
            </div>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
            Operations Management Console
          </h1>
          <p className="text-xs text-text-secondary mt-1 flex items-center justify-center gap-1.5">
            <ShieldAlert size={14} className="text-text-warning" aria-hidden="true" />
            <span>Authorized Store Operations &amp; Administration Only</span>
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-surface-elevated rounded-3xl border border-border-default p-6 sm:p-8 shadow-lg space-y-6">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-surface-danger-soft border border-border-default text-text-danger text-xs font-medium text-center"
            >
              {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5"
              >
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" size={17} aria-hidden="true" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gorkhacart.np"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-input-background border border-input-border text-text-primary placeholder:text-placeholder-text text-sm focus:outline-none focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/25 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" size={17} aria-hidden="true" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-input-background border border-input-border text-text-primary placeholder:text-placeholder-text text-sm focus:outline-none focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/25 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 rounded-xl btn-primary-orange disabled:opacity-50 text-sm font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} aria-hidden="true" /> Authenticating...
                </>
              ) : (
                <>
                  Access Operations Portal <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Back Link */}
        <div className="text-center mt-6">
          <Link
            href="/"
            className="text-xs font-semibold text-text-info hover:underline transition-colors inline-flex items-center gap-1"
          >
            ← Return to Gorkhacart Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
