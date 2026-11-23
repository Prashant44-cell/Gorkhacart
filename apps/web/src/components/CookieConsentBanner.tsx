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
      <div className="bg-white rounded-2xl p-5 border border-gray-300 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
            <Cookie size={20} />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span>Your Privacy & Cookie Choices</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-semibold">Nepal Privacy Act 2075</span>
            </h2>
            <p className="text-xs text-gray-600 leading-relaxed">
              We use essential storage strictly to keep your shopping basket, login session, and language preference working smoothly. We do not use third-party advertising tracking. Read our{" "}
              <Link href="/cookies" className="text-sky-700 underline font-medium hover:text-sky-900">
                Cookies Policy
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-sky-700 underline font-medium hover:text-sky-900">
                Privacy Policy
              </Link>.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-1 border-t border-gray-100">
          <button
            type="button"
            onClick={() => handleChoice("essential")}
            className="w-full sm:w-auto px-4 py-2 rounded-xl border border-gray-300 hover:bg-gray-100 text-gray-700 text-xs font-semibold transition-colors focus:ring-2 focus:ring-sky-500 focus:outline-none"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleChoice("all")}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors shadow-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
          >
            Accept All Cookies
          </button>
        </div>
      </div>
    </div>
  );
}
