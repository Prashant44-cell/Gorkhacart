"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Inbox,
  SearchX,
  RotateCcw,
  AlertCircle,
  Loader2,
  RefreshCw,
  Plus,
} from "lucide-react";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    onClick?: () => void;
    href?: string;
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  children?: React.ReactNode;
  className?: string;
}

/**
 * Standardized EmptyState view for empty tables, lists, and collections.
 */
export function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  children,
  className = "",
}: EmptyStateProps): React.JSX.Element {
  return (
    <div
      role="status"
      aria-label={title}
      className={`flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-border-default bg-surface-secondary p-8 text-center ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-primary text-text-secondary shadow-xs border border-border-default">
        {icon || <Inbox className="h-7 w-7 text-text-muted" aria-hidden="true" />}
      </div>

      <h3 className="mt-4 text-base font-semibold text-text-primary sm:text-lg">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-text-secondary">
        {description}
      </p>

      {(primaryAction || secondaryAction || children) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {primaryAction && (
            primaryAction.href ? (
              <Link
                href={primaryAction.href}
                className="inline-flex items-center gap-2 rounded-xl btn-primary-orange px-4 py-2.5 text-sm font-medium shadow-xs transition-colors"
              >
                {primaryAction.icon || <Plus className="h-4 w-4" aria-hidden="true" />}
                {primaryAction.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="inline-flex items-center gap-2 rounded-xl btn-primary-orange px-4 py-2.5 text-sm font-medium shadow-xs transition-colors cursor-pointer"
              >
                {primaryAction.icon || <Plus className="h-4 w-4" aria-hidden="true" />}
                {primaryAction.label}
              </button>
            )
          )}

          {secondaryAction && (
            secondaryAction.href ? (
              <Link
                href={secondaryAction.href}
                className="inline-flex items-center gap-2 rounded-xl border border-border-default bg-surface-primary px-4 py-2.5 text-sm font-medium text-text-primary shadow-2xs hover:bg-surface-elevated transition-colors"
              >
                {secondaryAction.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="inline-flex items-center gap-2 rounded-xl border border-border-default bg-surface-primary px-4 py-2.5 text-sm font-medium text-text-primary shadow-2xs hover:bg-surface-elevated transition-colors cursor-pointer"
              >
                {secondaryAction.label}
              </button>
            )
          )}

          {children}
        </div>
      )}
    </div>
  );
}

export interface NoResultsStateProps {
  query?: string;
  activeFilterCount?: number;
  onClearFilters: () => void;
  title?: string;
  description?: string;
  clearLabel?: string;
  className?: string;
}

/**
 * Standardized NoResultsState view displayed when search or filters return zero matches.
 */
export function NoResultsState({
  query,
  activeFilterCount,
  onClearFilters,
  title,
  description,
  clearLabel = "Clear all filters",
  className = "",
}: NoResultsStateProps): React.JSX.Element {
  const resolvedTitle = title || (query ? `No results for "${query}"` : "No matching results found");
  const resolvedDescription =
    description ||
    (activeFilterCount && activeFilterCount > 0
      ? `Try adjusting your search or removing some of the ${activeFilterCount} active filters.`
      : "Try checking your spelling or adjusting your keywords.");

  return (
    <div
      role="status"
      aria-label={resolvedTitle}
      className={`flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-border-default bg-surface-primary p-8 text-center shadow-xs ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-secondary text-text-muted">
        <SearchX className="h-7 w-7" aria-hidden="true" />
      </div>

      <h3 className="mt-4 text-base font-semibold text-text-primary sm:text-lg">
        {resolvedTitle}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-text-secondary">
        {resolvedDescription}
      </p>

      <div className="mt-6">
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center gap-2 rounded-xl border border-border-default bg-surface-primary px-4 py-2.5 text-sm font-medium text-text-primary shadow-2xs hover:bg-surface-secondary active:bg-surface-elevated transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4 text-text-secondary" aria-hidden="true" />
          {clearLabel}
        </button>
      </div>
    </div>
  );
}

export interface LoadingStateProps {
  message?: string;
  subMessage?: string;
  minHeight?: string | number;
  timeoutMs?: number;
  onRetry?: () => void;
  className?: string;
}

/**
 * Standardized LoadingState spinner view with optional timeout detection and retry CTA.
 */
export function LoadingState({
  message = "Loading data...",
  subMessage,
  minHeight = "240px",
  timeoutMs = 12000,
  onRetry,
  className = "",
}: LoadingStateProps): React.JSX.Element {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!timeoutMs || !onRetry) return;
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, timeoutMs);
    return () => clearTimeout(timer);
  }, [timeoutMs, onRetry]);

  const styleMinHeight = typeof minHeight === "number" ? `${minHeight}px` : minHeight;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{ minHeight: styleMinHeight }}
      className={`flex w-full flex-col items-center justify-center rounded-2xl border border-border-default bg-surface-primary p-8 text-center ${className}`}
    >
      {!timedOut ? (
        <>
          <div className="relative flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-text-accent" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm font-medium text-text-primary">{message}</p>
          {subMessage && (
            <p className="mt-1 text-xs text-text-secondary">{subMessage}</p>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-text-warning">
            This request is taking longer than usual.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={() => {
                setTimedOut(false);
                onRetry();
              }}
              className="inline-flex items-center gap-2 rounded-xl btn-primary-orange px-4 py-2 text-xs font-semibold shadow-xs cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry Request
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  error: Error | string;
  onRetry?: () => void;
  resetLabel?: string;
  className?: string;
}

/**
 * Standardized ErrorState view with contextual error message and retry action.
 */
export function ErrorState({
  title = "Unable to load data",
  error,
  onRetry,
  resetLabel = "Try Again",
  className = "",
}: ErrorStateProps): React.JSX.Element {
  const errorMessage = typeof error === "string" ? error : error?.message || "An unknown error occurred.";

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`flex min-h-[240px] w-full flex-col items-center justify-center rounded-2xl border border-border-default bg-surface-danger-soft p-8 text-center ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-primary border border-border-default text-text-danger">
        <AlertCircle className="h-7 w-7" aria-hidden="true" />
      </div>

      <h3 className="mt-4 text-base font-semibold text-text-primary sm:text-lg">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-text-danger font-mono break-words">
        {errorMessage}
      </p>

      {onRetry && (
        <div className="mt-6">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-danger-solid px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {resetLabel}
          </button>
        </div>
      )}
    </div>
  );
}
