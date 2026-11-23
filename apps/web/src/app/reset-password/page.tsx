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
      <div className="rounded-2xl bg-white border border-gray-200 p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Set New Password</h1>
        <p className="mt-2 text-xs text-gray-600 leading-relaxed">
          Create a new, strong password for your Gorkhacart customer account.
        </p>

        {error && (
          <p role="alert" className="my-4 p-3 rounded-lg bg-red-50 text-red-800 text-xs border border-red-200">
            {error}
          </p>
        )}

        {success ? (
          <div className="mt-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <CheckCircle2 size={18} />
              <span>Password Updated Successfully!</span>
            </div>
            <p className="text-xs text-emerald-800">
              Your password has been changed. Redirecting you to the sign-in page...
            </p>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-block px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors"
              >
                Sign In Now
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="new-password" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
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
                  className="auth-input focus:ring-2 focus:ring-sky-500 focus:outline-none focus:border-sky-500 w-full pl-9"
                />
                <Lock size={16} className="absolute left-3 top-3 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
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
                  className="auth-input focus:ring-2 focus:ring-sky-500 focus:outline-none focus:border-sky-500 w-full pl-9"
                />
                <Lock size={16} className="absolute left-3 top-3 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-orange w-full rounded-lg p-3 font-bold text-sm text-white disabled:opacity-60 focus:ring-2 focus:ring-orange-500 focus:outline-none transition-colors"
            >
              {loading ? "Updating password…" : "Update Password"}
            </button>

            <div className="p-3 bg-gray-50 rounded-lg flex items-center gap-2 text-[11px] text-gray-500">
              <ShieldCheck size={16} className="text-sky-600 shrink-0" />
              <span>Password will be securely hashed and updated in Supabase Auth.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
