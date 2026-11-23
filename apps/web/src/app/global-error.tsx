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
          body { background-color: #f8fafc; color: #1e293b; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 1.5rem; }
          .error-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 1.5rem; max-width: 520px; width: 100%; padding: 2rem; text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.02); }
          .badge { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: #fef3c7; color: #92400e; border: 1px solid #fde68a; margin-bottom: 1rem; }
          h1 { font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-bottom: 0.5rem; }
          .nepali-text { font-size: 0.875rem; font-weight: 600; color: #334155; margin-bottom: 0.75rem; }
          p { font-size: 0.8125rem; color: #64748b; line-height: 1.5; margin-bottom: 1.5rem; }
          .digest { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 0.75rem; padding: 0.5rem 0.75rem; font-family: monospace; font-size: 0.75rem; color: #334155; margin-bottom: 1.5rem; word-break: break-all; }
          .btn-group { display: flex; flex-direction: column; gap: 0.75rem; }
          .btn-primary { background: #0284c7; color: #ffffff; border: none; border-radius: 0.75rem; padding: 0.875rem 1.25rem; font-size: 0.875rem; font-weight: 700; cursor: pointer; transition: background 0.15s; text-decoration: none; display: inline-block; }
          .btn-primary:hover { background: #0369a1; }
          .btn-secondary { background: #f1f5f9; color: #334155; border: 1px solid #e2e8f0; border-radius: 0.75rem; padding: 0.875rem 1.25rem; font-size: 0.875rem; font-weight: 700; cursor: pointer; transition: background 0.15s; text-decoration: none; display: inline-block; }
          .btn-secondary:hover { background: #e2e8f0; }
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
