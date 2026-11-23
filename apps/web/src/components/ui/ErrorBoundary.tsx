"use client";

import React, { Component, type ErrorInfo, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home, ChevronDown, ChevronUp } from "lucide-react";

/**
 * Props for the Gorkhacart ErrorBoundary component.
 */
export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Custom fallback element or render prop */
  fallback?: ReactNode | ((props: { error: Error; reset: () => void }) => ReactNode);
  /** Callback fired when an error is caught */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** Callback fired when the boundary is reset */
  onReset?: () => void;
  /** Array of values that, when changed, automatically reset the boundary */
  resetKeys?: unknown[];
  /** Optional descriptive label of the bounded section */
  sectionName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: (Error & { digest?: string }) | null;
  showDetails: boolean;
}

/**
 * Enterprise-grade React 19 ErrorBoundary with Gorkhacart branding,
 * bilingual Nepali/English messaging, error digest tracking, and automatic reset.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
    // Log error report for monitoring
    if (process.env.NODE_ENV !== "test") {
      console.error("[Gorkhacart ErrorBoundary Caught]", error, errorInfo);
    }
  }

  public override componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    const { resetKeys } = this.props;
    const { hasError } = this.state;

    if (hasError && resetKeys && prevProps.resetKeys) {
      const hasChanged = resetKeys.some(
        (key, index) => key !== prevProps.resetKeys?.[index]
      );
      if (hasChanged) {
        this.resetErrorBoundary();
      }
    }
  }

  public resetErrorBoundary = (): void => {
    if (this.props.onReset) {
      this.props.onReset();
    }
    this.setState({
      hasError: false,
      error: null,
      showDetails: false,
    });
  };

  private toggleDetails = (): void => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  public override render(): ReactNode {
    const { hasError, error, showDetails } = this.state;
    const { children, fallback, sectionName } = this.props;

    if (!hasError || !error) {
      return children;
    }

    if (fallback) {
      if (typeof fallback === "function") {
        return fallback({ error, reset: this.resetErrorBoundary });
      }
      return fallback;
    }

    const digest = error.digest;

    return (
      <div
        role="alert"
        aria-live="assertive"
        className="w-full my-6 rounded-2xl border border-red-200 bg-red-50/50 p-6 sm:p-8 text-neutral-800 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                Gorkhacart Shield
              </span>
              {sectionName && (
                <span className="text-xs text-neutral-500">
                  Section: {sectionName}
                </span>
              )}
            </div>
            <h3 className="mt-1 text-lg font-bold text-neutral-900">
              Something went wrong loading this section
            </h3>
            <p className="text-sm font-medium text-red-700">
              यो खण्ड लोड गर्दा केही त्रुटि भयो। कृपया पुन: प्रयास गर्नुहोस्।
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-white/80 p-3.5 border border-red-100 text-sm text-neutral-600">
          <p className="font-mono text-xs text-neutral-700 break-words">
            {error.message || "An unexpected runtime error occurred."}
          </p>
          {digest && (
            <p className="mt-1 text-xs text-neutral-400 font-mono">
              Error Digest: <span className="text-neutral-600">{digest}</span>
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={this.resetErrorBoundary}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try Again / पुनः प्रयास गर्नुहोस्
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-neutral-700 border border-neutral-200 shadow-xs hover:bg-neutral-50 transition-colors"
          >
            <Home className="h-4 w-4 text-neutral-500" aria-hidden="true" />
            Return to Home / गृहपृष्ठ
          </Link>

          <button
            type="button"
            onClick={this.toggleDetails}
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-800 cursor-pointer"
          >
            {showDetails ? (
              <>
                Hide Details <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Technical Details <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>

        {showDetails && error.stack && (
          <div className="mt-4 overflow-x-auto rounded-lg bg-neutral-900 p-4 text-xs font-mono text-red-300">
            <pre className="whitespace-pre-wrap">{error.stack}</pre>
          </div>
        )}
      </div>
    );
  }
}
