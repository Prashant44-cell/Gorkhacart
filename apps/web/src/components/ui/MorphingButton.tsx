"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Loader2, Send, Sparkles, X } from "lucide-react";
import clsx from "clsx";

export interface MorphingButtonProps {
  buttonText: string;
  onSubmit: (value: string) => void | Promise<void>;
  placeholder?: string;
  inputType?: React.HTMLInputTypeAttribute;
  defaultValue?: string;
  submitLabel?: string;
  successMessage?: string;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  icon?: React.ReactNode;
  variant?: "primary" | "info" | "success" | "surface";
}

/**
 * Floating MorphingButton that smoothly expands from an interactive CTA pill
 * into a floating inline input bar with keyboard submit (Enter) and Escape-to-close.
 */
export function MorphingButton({
  buttonText,
  onSubmit,
  placeholder = "Enter your email...",
  inputType = "email",
  defaultValue = "",
  submitLabel = "Send",
  successMessage,
  className,
  disabled = false,
  ariaLabel,
  icon,
  variant = "info",
}: MorphingButtonProps) {
  const inputId = useId();
  const [expanded, setExpanded] = useState(false);
  const [value, setValue] = useState(defaultValue);
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (expanded) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setExpanded(false);
        setErrorMsg("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [expanded]);

  const handleOpen = () => {
    if (disabled) return;
    setErrorMsg("");
    setSubmittedNotice("");
    setExpanded(true);
  };

  const handleCollapse = () => {
    setExpanded(false);
    setErrorMsg("");
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setErrorMsg("Please enter a value.");
      inputRef.current?.focus();
      return;
    }

    setErrorMsg("");
    setSubmitting(true);
    try {
      await onSubmit(trimmed);
      setValue("");
      setExpanded(false);
      setSubmittedNotice(successMessage || `Submitted: ${trimmed}`);
      setTimeout(() => setSubmittedNotice(""), 4000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not complete submission."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const variantClasses: Record<
    NonNullable<MorphingButtonProps["variant"]>,
    string
  > = {
    primary:
      "bg-accent-primary hover:bg-accent-hover text-white border-transparent shadow-sm",
    info: "bg-accent-info hover:opacity-90 text-text-inverse border-transparent shadow-sm",
    success:
      "bg-accent-success-solid hover:opacity-90 text-white border-transparent shadow-sm",
    surface:
      "bg-surface-primary hover:bg-surface-elevated text-text-primary border-border-default shadow-xs",
  };

  return (
    <div
      ref={containerRef}
      className={clsx("inline-flex flex-col items-start gap-1.5 max-w-full", className)}
    >
      <div
        className={clsx(
          "relative inline-flex items-center transition-all duration-300 ease-out",
          expanded
            ? "w-full sm:w-80 rounded-full bg-surface-elevated border-2 border-focus-ring shadow-xl p-1"
            : "rounded-full"
        )}
      >
        {!expanded ? (
          <button
            type="button"
            disabled={disabled}
            onClick={handleOpen}
            aria-label={ariaLabel || buttonText}
            className={clsx(
              "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-xs font-bold transition-all duration-200 cursor-pointer",
              "hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed",
              variantClasses[variant]
            )}
          >
            {icon || <Sparkles size={14} aria-hidden="true" />}
            <span>{buttonText}</span>
          </button>
        ) : (
          <form
            onSubmit={handleFormSubmit}
            className="flex items-center gap-1.5 w-full"
          >
            <input
              ref={inputRef}
              id={inputId}
              type={inputType}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  handleCollapse();
                }
              }}
              placeholder={placeholder}
              aria-label={ariaLabel || placeholder}
              required
              disabled={submitting}
              className="no-floating-input flex-1 min-w-0 bg-transparent px-3 py-1.5 text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none border-none"
            />
            <button
              type="submit"
              disabled={submitting}
              aria-label={submitLabel}
              className="px-3 py-1.5 rounded-full bg-accent-info hover:opacity-90 text-text-inverse text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
              ) : (
                <Send size={12} aria-hidden="true" />
              )}
              <span>{submitLabel}</span>
            </button>
            <button
              type="button"
              onClick={handleCollapse}
              aria-label="Close input"
              className="p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary transition-colors shrink-0"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </form>
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="text-[11px] font-semibold text-text-danger px-2">
          {errorMsg}
        </p>
      )}
      {submittedNotice && (
        <p
          role="status"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-success px-2"
        >
          <Check size={12} aria-hidden="true" />
          <span>{submittedNotice}</span>
        </p>
      )}
    </div>
  );
}
