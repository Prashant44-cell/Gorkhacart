"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters in length.");
      return;
    }
    if (password.length > 72) {
      setError("Password cannot exceed 72 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to update password.");
      }
      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    } catch (err) {
      setPassword("");
      setConfirmPassword("");
      setError(err instanceof Error ? err.message : "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
      <div className="rounded-2xl bg-surface-primary border border-border-default p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-text-primary">Set New Password</h1>
        <p className="mt-2 text-xs text-text-secondary leading-relaxed">
          Create a new, strong password for your Gorkhacart customer account.
        </p>

        {error && (
          <p role="alert" className="my-4 p-3 rounded-lg bg-surface-danger-soft text-text-danger text-xs border border-border-default">
            {error}
          </p>
        )}

        {success ? (
          <div className="mt-6 p-4 rounded-xl bg-surface-success-soft border border-border-default text-text-primary space-y-3">
            <div className="flex items-center gap-2 text-text-success font-bold text-sm">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Password Updated Successfully!</span>
            </div>
            <p className="text-xs text-text-secondary">
              Your password has been changed. Redirecting you to the sign-in page...
            </p>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-block px-4 py-2 bg-accent-success-solid hover:opacity-90 text-white rounded-lg text-xs font-bold transition-opacity"
              >
                Sign In Now
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="new-password" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                New Password (minimum 8 characters)
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Enter new password"
                  className="auth-input w-full pl-9"
                />
                <Lock size={16} className="absolute left-3 top-3 text-text-muted pointer-events-none" aria-hidden="true" />
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Re-enter new password"
                  className="auth-input w-full pl-9"
                />
                <Lock size={16} className="absolute left-3 top-3 text-text-muted pointer-events-none" aria-hidden="true" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-orange w-full rounded-lg p-3 font-bold text-sm disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              {loading ? "Updating password…" : "Update Password"}
            </button>

            <div className="p-3 bg-surface-secondary border border-border-subtle rounded-lg flex items-center gap-2 text-[11px] text-text-secondary">
              <ShieldCheck size={16} className="text-text-info shrink-0" aria-hidden="true" />
              <span>Password will be securely hashed and updated in Supabase Auth.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
