"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Cookie, Shield, Check, X } from "lucide-react";

export function CookieConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem("gk_cookie_consent");
      if (!consent) {
        // Small delay so page renders smoothly first
        const timer = setTimeout(() => setIsVisible(true), 600);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore if localStorage unavailable
    }
  }, []);

  const handleChoice = (preference: "all" | "essential") => {
    try {
      localStorage.setItem("gk_cookie_consent", preference);
    } catch {
      // Ignore storage errors
    }
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie and Privacy Consent"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-xl z-50 animate-in fade-in slide-in-from-bottom-5 duration-300"
    >
      <div className="bg-surface-elevated rounded-2xl p-5 border border-border-default shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-warning-soft text-text-warning flex items-center justify-center shrink-0 border border-border-default">
            <Cookie size={20} />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
              <span>Your Privacy & Cookie Choices</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-info-soft text-text-info border border-border-default font-semibold">Nepal Privacy Act 2075</span>
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              We use essential storage strictly to keep your shopping basket, login session, and language preference working smoothly. We do not use third-party advertising tracking. Read our{" "}
              <Link href="/cookies" className="text-text-info underline font-medium hover:opacity-80">
                Cookies Policy
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-text-info underline font-medium hover:opacity-80">
                Privacy Policy
              </Link>.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-1 border-t border-border-subtle">
          <button
            type="button"
            onClick={() => handleChoice("essential")}
            className="w-full sm:w-auto px-4 py-2 rounded-xl border border-border-default bg-surface-primary hover:bg-surface-secondary text-text-primary text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring focus:outline-none"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleChoice("all")}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-accent-info hover:opacity-90 text-text-inverse text-xs font-bold transition-opacity shadow-sm focus-visible:outline-2 focus-visible:outline-focus-ring focus:outline-none"
          >
            Accept All Cookies
          </button>
        </div>
      </div>
    </div>
  );
}
