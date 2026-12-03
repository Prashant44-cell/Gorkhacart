"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Gorkhacart Global Root Error caught an unhandled fatal error:", error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Application Error | Gorkhacart Nepal</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
          :root { --ge-page: #f8fafc; --ge-card: #ffffff; --ge-border: #cbd5e1; --ge-text: #0f172a; --ge-muted: #475569; --ge-secondary-bg: #f1f5f9; --ge-secondary-hover: #e2e8f0; --ge-badge-bg: #fef3c7; --ge-badge-fg: #92400e; --ge-badge-border: #fde68a; --ge-primary-bg: #0369a1; --ge-primary-hover: #075985; --ge-primary-fg: #ffffff; } @media (prefers-color-scheme: dark) { :root { --ge-page: #090e1a; --ge-card: #111827; --ge-border: #334155; --ge-text: #f1f5f9; --ge-muted: #cbd5e1; --ge-secondary-bg: #1a2333; --ge-secondary-hover: #1f2937; --ge-badge-bg: rgba(251, 191, 36, 0.16); --ge-badge-fg: #fbbf24; --ge-badge-border: #334155; --ge-primary-bg: #38bdf8; --ge-primary-hover: #7dd3fc; --ge-primary-fg: #090e1a; } } html[data-theme="dark"] { --ge-page: #090e1a; --ge-card: #111827; --ge-border: #334155; --ge-text: #f1f5f9; --ge-muted: #cbd5e1; --ge-secondary-bg: #1a2333; --ge-secondary-hover: #1f2937; --ge-badge-bg: rgba(251, 191, 36, 0.16); --ge-badge-fg: #fbbf24; --ge-badge-border: #334155; --ge-primary-bg: #38bdf8; --ge-primary-hover: #7dd3fc; --ge-primary-fg: #090e1a; } body { background-color: var(--ge-page); color: var(--ge-text); display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 1.5rem; }
          .error-card { background: var(--ge-card); border: 1px solid var(--ge-border); border-radius: 1.5rem; max-width: 520px; width: 100%; padding: 2rem; text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.02); }
          .badge { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: var(--ge-badge-bg); color: var(--ge-badge-fg); border: 1px solid var(--ge-badge-border); margin-bottom: 1rem; }
          h1 { font-size: 1.5rem; font-weight: 800; color: var(--ge-text); margin-bottom: 0.5rem; }
          .nepali-text { font-size: 0.875rem; font-weight: 600; color: var(--ge-text); margin-bottom: 0.75rem; }
          p { font-size: 0.8125rem; color: var(--ge-muted); line-height: 1.5; margin-bottom: 1.5rem; }
          .digest { background: var(--ge-secondary-bg); border: 1px solid var(--ge-border); border-radius: 0.75rem; padding: 0.5rem 0.75rem; font-family: monospace; font-size: 0.75rem; color: var(--ge-text); margin-bottom: 1.5rem; word-break: break-all; }
          .btn-group { display: flex; flex-direction: column; gap: 0.75rem; }
          .btn-primary { background: var(--ge-primary-bg); color: var(--ge-primary-fg); border: none; border-radius: 0.75rem; padding: 0.875rem 1.25rem; font-size: 0.875rem; font-weight: 700; cursor: pointer; transition: background 0.15s; text-decoration: none; display: inline-block; }
          .btn-primary:hover { background: var(--ge-primary-hover); }
          .btn-secondary { background: var(--ge-secondary-bg); color: var(--ge-text); border: 1px solid var(--ge-border); border-radius: 0.75rem; padding: 0.875rem 1.25rem; font-size: 0.875rem; font-weight: 700; cursor: pointer; transition: background 0.15s; text-decoration: none; display: inline-block; }
          .btn-secondary:hover { background: var(--ge-secondary-hover); }
        `}</style>
      </head>
      <body>
        <div className="error-card">
          <div className="badge">
            <span>Critical Exception</span>
            <span>•</span>
            <span>गम्भीर त्रुटि</span>
          </div>

          <h1>Application Failed to Initialize</h1>
          <div className="nepali-text">
            माफ गर्नुहोस्, अनुप्रयोग सुरु गर्न सकिएन।
          </div>

          <p>
            A fatal exception occurred in the root application layout. You can reload the page or return to the main storefront.
          </p>

          {error.digest && (
            <div className="digest">
              Reference ID: {error.digest}
            </div>
          )}

          <div className="btn-group">
            <button
              type="button"
              onClick={() => reset()}
              className="btn-primary"
            >
              Reload Application (पुनः लोड गर्नुहोस्)
            </button>
            <a href="/" className="btn-secondary">
              Storefront Home (गृहपृष्ठमा जानुहोस्)
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
