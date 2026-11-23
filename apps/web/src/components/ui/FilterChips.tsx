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
      <span className="text-xs font-medium text-neutral-500 mr-1">
        Active Filters:
      </span>

      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-100/80 px-2.5 py-1 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-200/70"
        >
          <span className="text-neutral-500 font-normal">{chip.label}:</span>
          <span className="font-semibold text-neutral-900">{chip.valueDisplay}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove filter ${chip.label}: ${chip.valueDisplay}`}
            className="ml-0.5 rounded p-0.5 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 transition-colors cursor-pointer"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </span>
      ))}

      <button
        type="button"
        onClick={onClearAll}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-orange-600 hover:bg-orange-50 hover:text-orange-700 transition-colors cursor-pointer"
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
        {clearAllLabel}
      </button>
    </div>
  );
}
