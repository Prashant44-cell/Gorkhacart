"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail, ShieldCheck } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to send reset instructions.");
      }
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
      <div className="rounded-2xl bg-white border border-gray-200 p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-xs text-sky-700 hover:text-sky-900 font-semibold"
          >
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </div>

        <h1 className="text-2xl font-bold text-gray-900">Reset Your Password</h1>
        <p className="mt-2 text-xs text-gray-600 leading-relaxed">
          Enter the email address associated with your Gorkhacart customer account. We will send you a secure link to reset your password.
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
              <span>Password Recovery Link Sent</span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              If an account is registered with <strong className="font-semibold">{email}</strong>, you will receive an email shortly with instructions to choose a new password.
            </p>
            <p className="text-[11px] text-emerald-700">
              Please check your inbox and spam folder. The recovery link will expire after 1 hour.
            </p>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-block px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors"
              >
                Return to Login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="recovery-email" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                Account Email Address
              </label>
              <div className="relative">
                <input
                  id="recovery-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  placeholder="your.email@example.com"
                  className="auth-input focus:ring-2 focus:ring-sky-500 focus:outline-none focus:border-sky-500 w-full pl-9"
                />
                <Mail size={16} className="absolute left-3 top-3 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-orange w-full rounded-lg p-3 font-bold text-sm text-white disabled:opacity-60 focus:ring-2 focus:ring-orange-500 focus:outline-none transition-colors"
            >
              {loading ? "Sending link…" : "Send Reset Link"}
            </button>

            <div className="p-3 bg-gray-50 rounded-lg flex items-center gap-2 text-[11px] text-gray-500">
              <ShieldCheck size={16} className="text-sky-600 shrink-0" />
              <span>Protected by Supabase Auth with PKCE verification.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
