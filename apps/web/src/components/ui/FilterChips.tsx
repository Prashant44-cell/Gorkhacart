"use client";

import React from "react";
import { X, RotateCcw } from "lucide-react";

export interface FilterChip {
  key: string;
  label: string;
  valueDisplay: string;
  onRemove: () => void;
}

export interface FilterChipsProps {
  chips: FilterChip[];
  onClearAll: () => void;
  className?: string;
  clearAllLabel?: string;
}

/**
 * FilterChips renders active filter tags with individual dismiss buttons
 * and a batch "Clear All" action. Returns null when chips is empty.
 */
export function FilterChips({
  chips,
  onClearAll,
  className = "",
  clearAllLabel = "Clear all",
}: FilterChipsProps): React.JSX.Element | null {
  if (!chips || chips.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Active filters"
      className={`flex flex-wrap items-center gap-2 py-2 ${className}`}
    >
      <span className="text-xs font-medium text-text-secondary mr-1">
        Active Filters:
      </span>

      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-surface-secondary px-2.5 py-1 text-xs font-medium text-text-primary transition-colors hover:bg-surface-elevated"
        >
          <span className="text-text-secondary font-normal">{chip.label}:</span>
          <span className="font-semibold text-text-primary">{chip.valueDisplay}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove filter ${chip.label}: ${chip.valueDisplay}`}
            className="ml-0.5 rounded p-0.5 text-text-muted hover:bg-surface-primary hover:text-text-primary transition-colors cursor-pointer"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </span>
      ))}

      <button
        type="button"
        onClick={onClearAll}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-text-accent hover:bg-surface-accent-soft transition-colors cursor-pointer"
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
        {clearAllLabel}
      </button>
    </div>
  );
}
