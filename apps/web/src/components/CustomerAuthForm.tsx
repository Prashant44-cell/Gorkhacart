"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

export function CustomerAuthForm({
  initialMode = "login",
  initialError = "",
}: {
  initialMode?: "login" | "signup";
  initialError?: string;
}) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [error, setError] = useState(initialError);
  const [infoMessage, setInfoMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mode === "signup" ? { name: name.trim() } : {}),
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Unable to sign in.");
      }

      if (result.requiresConfirmation) {
        setInfoMessage(
          result.message ||
          "Account created! Please check your email inbox to confirm your address before signing in."
        );
        setPassword("");
        return;
      }

      if (result.user) {
        useAuthStore.getState().setAuth(undefined, result.user);
        router.push("/profile");
      }
    } catch (err) {
      // Zero out sensitive password immediately on error while preserving entered name & email
      setPassword("");
      setError(err instanceof Error ? err.message : "Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full max-w-md mx-auto rounded-2xl bg-surface-primary border border-border-default p-6 sm:p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-text-primary">
        {mode === "login" ? "Sign in to Gorkhacart" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm text-text-secondary">
        Use your email and password to shop and manage your orders.
      </p>

      {error && (
        <p role="alert" className="my-4 p-3 rounded-lg bg-surface-danger-soft text-text-danger text-sm border border-border-default">
          {error}
        </p>
      )}

      {infoMessage && (
        <div role="status" className="my-4 p-3 rounded-lg bg-surface-success-soft text-text-success text-sm border border-border-default">
          <p className="font-semibold">Check your email</p>
          <p className="mt-1 text-xs">{infoMessage}</p>
        </div>
      )}

      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "signup" && (
          <div>
            <label htmlFor="auth-name" className="block text-sm font-medium text-text-secondary">
              Full name
            </label>
            <input
              id="auth-name"
              name="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              className="auth-input focus-visible:outline-2 focus-visible:outline-focus-ring"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-sm font-medium text-text-secondary">
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            maxLength={254}
            className="auth-input focus-visible:outline-2 focus-visible:outline-focus-ring"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="auth-password" className="block text-sm font-medium text-text-secondary">
              Password
            </label>
            {mode === "login" && (
              <Link
                href="/forgot-password"
                className="text-xs text-text-info hover:opacity-80 hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <input
            id="auth-password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={mode === "signup" ? 8 : 1}
            maxLength={72}
            className="auth-input focus-visible:outline-2 focus-visible:outline-focus-ring"
          />
        </div>

        {mode === "signup" && (
          <div className="flex items-start gap-2 text-sm text-text-secondary">
            <input
              id="auth-terms"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              required
              className="mt-1 h-4 w-4 rounded border-input-border bg-input-background text-text-info focus:ring-2 focus:ring-focus-ring"
            />
            <label htmlFor="auth-terms">
              I agree to the{" "}
              <Link href="/terms" className="underline text-text-info hover:opacity-85">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline text-text-info hover:opacity-85">
                Privacy Policy
              </Link>
              .
            </label>
          </div>
        )}

        <button
          disabled={loading}
          className="btn-primary-orange w-full rounded-lg p-3 font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-focus-ring"
        >
          {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>

      <button
        type="button"
        className="mt-5 text-sm text-text-info underline hover:opacity-85 transition-opacity focus-visible:outline-2 focus-visible:outline-focus-ring rounded"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setError("");
          setInfoMessage("");
          setPassword("");
        }}
      >
        {mode === "login" ? "New here? Create an account" : "Already registered? Sign in"}
      </button>
    </section>
  );
}
