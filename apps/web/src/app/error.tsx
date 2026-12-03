"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  Home,
  HelpCircle,
  Copy,
  Check,
} from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    // Log error to console for diagnostic monitoring
    console.error("Gorkhacart Application Error Boundary caught an exception:", error);
  }, [error]);

  const copyDigest = () => {
    if (error.digest && typeof navigator !== "undefined") {
      navigator.clipboard.writeText(error.digest).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-surface-primary rounded-3xl shadow-xl border border-border-default p-6 sm:p-8 text-center space-y-6">
        {/* Warning Icon Container */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-surface-warning-soft border border-border-default flex items-center justify-center text-text-warning shadow-xs">
          <AlertTriangle size={32} />
        </div>

        {/* Bilingual Heading & Explanation */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-surface-warning-soft text-text-warning border border-border-default">
            <span>System Notice</span>
            <span>•</span>
            <span>सिस्टम सूचना</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
            Something Went Wrong
          </h1>
          <p className="text-sm font-semibold text-text-secondary">
            माफ गर्नुहोस्, पृष्ठ लोड गर्दा अप्रत्याशित त्रुटि देखा पर्यो।
          </p>

          <p className="text-xs text-text-secondary max-w-md mx-auto pt-1 leading-relaxed">
            An unexpected error occurred while loading this view. You can attempt to retry the request or navigate back to the home catalog.
          </p>
        </div>

        {/* Error Digest Reference (if available) */}
        {error.digest && (
          <div className="bg-surface-secondary border border-border-default rounded-xl p-3 text-left flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-[11px] font-bold text-text-muted uppercase tracking-wider">
                Error Reference ID
              </span>
              <code className="text-xs font-mono text-text-primary truncate block">
                {error.digest}
              </code>
            </div>
            <button
              type="button"
              onClick={copyDigest}
              className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded-lg transition-colors shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Copy error reference code"
              aria-label="Copy error reference"
            >
              {copied ? <Check size={16} className="text-text-success" /> : <Copy size={16} />}
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Try Again */}
          <button
            type="button"
            onClick={reset}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-accent-info hover:opacity-90 text-text-inverse text-xs font-bold rounded-xl shadow-xs transition-all active:scale-[0.98] min-h-[44px]"
          >
            <RefreshCw size={15} />
            <span>Try Again (पुनः प्रयास)</span>
          </button>

          {/* Go Back */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                window.history.back();
              } else {
                window.location.assign("/");
              }
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-surface-primary border border-border-default hover:bg-surface-secondary text-text-primary text-xs font-bold rounded-xl shadow-2xs transition-all active:scale-[0.98] min-h-[44px]"
          >
            <ArrowLeft size={15} />
            <span>Go Back (पछाडि जानुहोस्)</span>
          </button>

          {/* Return to Storefront Home */}
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-surface-secondary border border-border-default hover:bg-surface-elevated text-text-primary text-xs font-bold rounded-xl transition-colors min-h-[44px]"
          >
            <Home size={15} />
            <span>Storefront Home</span>
          </Link>

          {/* Help Center */}
          <Link
            href="/help"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-surface-secondary border border-border-default hover:bg-surface-elevated text-text-primary text-xs font-bold rounded-xl transition-colors min-h-[44px]"
          >
            <HelpCircle size={15} />
            <span>Customer Support</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
