"use client";

import React, { useId } from "react";
import clsx from "clsx";

export interface FloatingInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  leadingIcon?: React.ReactNode;
  trailingElement?: React.ReactNode;
  error?: string;
  wrapperClassName?: string;
  labelClassName?: string;
}

/**
 * Reusable FloatingInput control with animated floating label, soft shadow elevation,
 * and preserved `placeholder` + `<label htmlFor>` accessibility for all forms & tests.
 */
export const FloatingInput = React.forwardRef<HTMLInputElement, FloatingInputProps>(
  function FloatingInput(
    {
      id,
      label,
      leadingIcon,
      trailingElement,
      error,
      wrapperClassName,
      labelClassName,
      className,
      placeholder,
      ...props
    },
    ref
  ) {
    const generatedId = useId();
    const inputId = id || generatedId;
    const effectivePlaceholder = placeholder ?? " ";

    return (
      <div className={clsx("w-full", wrapperClassName)}>
        <div className="relative group">
          {leadingIcon && (
            <span
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-text-info transition-colors z-10"
              aria-hidden="true"
            >
              {leadingIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            placeholder={effectivePlaceholder}
            className={clsx(
              "peer gk-floating-input w-full rounded-xl border bg-input-background text-sm text-text-primary transition-all duration-200",
              error ? "border-accent-danger" : "border-input-border",
              label
                ? "pt-5 pb-2 placeholder:text-transparent focus:placeholder:text-placeholder-text"
                : "py-2.5 placeholder:text-placeholder-text",
              leadingIcon ? "pl-10" : "pl-3.5",
              trailingElement ? "pr-10" : "pr-3.5",
              className
            )}
            {...props}
          />

          {label && (
            <label
              htmlFor={inputId}
              className={clsx(
                "pointer-events-none absolute transition-all duration-200 ease-out origin-left truncate max-w-[calc(100%-2.5rem)]",
                leadingIcon ? "left-10" : "left-3.5",
                "top-1.5 translate-y-0 text-[10px] font-bold uppercase tracking-wider text-text-info",
                "peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-medium peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:text-text-secondary",
                "peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold peer-focus:uppercase peer-focus:tracking-wider peer-focus:text-text-info",
                labelClassName
              )}
            >
              {label}
            </label>
          )}

          {trailingElement && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
              {trailingElement}
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-1 text-[11px] font-semibold text-text-danger">
            {error}
          </p>
        )}
      </div>
    );
  }
);
