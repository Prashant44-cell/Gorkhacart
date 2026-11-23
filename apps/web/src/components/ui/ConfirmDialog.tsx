"use client";

import React, { useState, useEffect, useRef } from "react";
import { AlertTriangle, AlertOctagon, X, Loader2 } from "lucide-react";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  
  // Content
  title: string;
  message: string;
  consequences?: string[]; // Bulleted list of irreversible consequences
  
  // Protection Level
  severity?: "warning" | "danger" | "critical";
  requireTypedConfirmation?: boolean;
  typedPhrase?: string; // e.g. "DELETE" or entity name
  typedPhrasePlaceholder?: string;
  
  // Actions & State
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
}

/**
 * Enterprise Two-Tier Destructive Action Protection Dialog.
 * Tier 1: Standard confirmation with consequence warning bullets.
 * Tier 2: Critical confirmation requiring exact phrase input before enabling CTA.
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  consequences,
  severity = "danger",
  requireTypedConfirmation = false,
  typedPhrase = "DELETE",
  typedPhrasePlaceholder,
  confirmLabel,
  cancelLabel = "Cancel",
  isLoading = false,
}: ConfirmDialogProps): React.JSX.Element | null {
  const [typedInput, setTypedInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Reset typed input when dialog opens or closes
  useEffect(() => {
    if (isOpen) {
      setTypedInput("");
      setSubmitting(false);
      isSubmittingRef.current = false;
      // Auto-focus input or dialog
      const timer = setTimeout(() => {
        if (requireTypedConfirmation && inputRef.current) {
          inputRef.current.focus();
        } else if (dialogRef.current) {
          dialogRef.current.focus();
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, requireTypedConfirmation]);

  // Handle Escape key to close dialog
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading && !submitting && !isSubmittingRef.current) {
        e.stopImmediatePropagation();
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, submitting, onClose]);

  if (!isOpen) return null;

  const isCritical = severity === "critical" || requireTypedConfirmation;
  const isMatch = !requireTypedConfirmation || typedInput.trim() === typedPhrase.trim();
  const busy = isLoading || submitting;
  const isSubmitDisabled = !isMatch || busy;

  const handleConfirm = async () => {
    if (isSubmitDisabled || isSubmittingRef.current) return;
    try {
      isSubmittingRef.current = true;
      setSubmitting(true);
      await onConfirm();
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  const resolvedConfirmLabel =
    confirmLabel ||
    (isCritical ? "Delete Permanently" : severity === "danger" ? "Confirm Action" : "Continue");

  // Severity-dependent colors & icons
  const severityConfig = {
    warning: {
      badgeBg: "bg-amber-100 text-amber-700",
      border: "border-amber-200",
      btnBg: "bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white focus:ring-amber-500",
      icon: <AlertTriangle className="h-6 w-6 text-amber-600" aria-hidden="true" />,
    },
    danger: {
      badgeBg: "bg-red-100 text-red-700",
      border: "border-red-200",
      btnBg: "bg-red-600 hover:bg-red-700 active:bg-red-800 text-white focus:ring-red-500",
      icon: <AlertTriangle className="h-6 w-6 text-red-600" aria-hidden="true" />,
    },
    critical: {
      badgeBg: "bg-red-200 text-red-900 font-bold",
      border: "border-red-300",
      btnBg: "bg-red-700 hover:bg-red-800 active:bg-red-900 text-white focus:ring-red-600",
      icon: <AlertOctagon className="h-6 w-6 text-red-700" aria-hidden="true" />,
    },
  };

  const activeConfig = severityConfig[severity] || severityConfig.danger;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs transition-opacity"
        onClick={() => {
          if (!busy) onClose();
        }}
        aria-hidden="true"
      />

      {/* Dialog Card */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl focus:outline-none sm:p-7"
      >
        {/* Header with Close Button */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${activeConfig.badgeBg}`}>
              {activeConfig.icon}
            </div>
            <div>
              <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${activeConfig.badgeBg}`}>
                {severity === "critical" ? "Critical Action" : severity === "danger" ? "Danger Zone" : "Warning"}
              </span>
              <h2 id="confirm-dialog-title" className="text-lg font-bold text-neutral-900 sm:text-xl">
                {title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Message */}
        <p id="confirm-dialog-description" className="mt-4 text-sm text-neutral-600">
          {message}
        </p>

        {/* Consequence Warning Bullets */}
        {consequences && consequences.length > 0 && (
          <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-700">
              Consequences:
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs text-neutral-600 list-disc list-inside">
              {consequences.map((c, idx) => (
                <li key={idx} className="leading-relaxed">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Typed Confirmation Phrase Input (Tier 2) */}
        {requireTypedConfirmation && (
          <div className="mt-5 space-y-2 rounded-xl border border-red-200 bg-red-50/40 p-4">
            <label htmlFor="confirm-phrase-input" className="block text-xs font-semibold text-neutral-800">
              To proceed, please type <strong className="font-mono text-red-700">{typedPhrase}</strong> below:
            </label>
            <input
              id="confirm-phrase-input"
              ref={inputRef}
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isSubmitDisabled && !isSubmittingRef.current) {
                  e.preventDefault();
                  handleConfirm();
                }
              }}
              disabled={busy}
              placeholder={typedPhrasePlaceholder || `Type "${typedPhrase}" to confirm`}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-mono text-neutral-900 shadow-2xs placeholder:text-neutral-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              autoComplete="off"
              spellCheck="false"
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-neutral-100">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="w-full sm:w-auto rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-2xs hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitDisabled}
            className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${activeConfig.btnBg}`}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />}
            {resolvedConfirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
