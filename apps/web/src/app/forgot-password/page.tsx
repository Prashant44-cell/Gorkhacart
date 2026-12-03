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
      <div className="rounded-2xl bg-surface-primary border border-border-default p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-xs text-text-info hover:underline font-semibold"
          >
            <ArrowLeft size={14} aria-hidden="true" /> Back to Sign In
          </Link>
        </div>

        <h1 className="text-2xl font-bold text-text-primary">Reset Your Password</h1>
        <p className="mt-2 text-xs text-text-secondary leading-relaxed">
          Enter the email address associated with your Gorkhacart customer account. We will send you a secure link to reset your password.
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
              <span>Password Recovery Link Sent</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              If an account is registered with <strong className="font-semibold text-text-primary">{email}</strong>, you will receive an email shortly with instructions to choose a new password.
            </p>
            <p className="text-[11px] text-text-success">
              Please check your inbox and spam folder. The recovery link will expire after 1 hour.
            </p>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-block px-4 py-2 bg-accent-success-solid hover:opacity-90 text-white rounded-lg text-xs font-bold transition-opacity"
              >
                Return to Login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="recovery-email" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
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
                  className="auth-input w-full pl-9"
                />
                <Mail size={16} className="absolute left-3 top-3 text-text-muted pointer-events-none" aria-hidden="true" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-orange w-full rounded-lg p-3 font-bold text-sm disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              {loading ? "Sending link…" : "Send Reset Link"}
            </button>

            <div className="p-3 bg-surface-secondary border border-border-subtle rounded-lg flex items-center gap-2 text-[11px] text-text-secondary">
              <ShieldCheck size={16} className="text-text-info shrink-0" aria-hidden="true" />
              <span>Protected by Supabase Auth with PKCE verification.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
