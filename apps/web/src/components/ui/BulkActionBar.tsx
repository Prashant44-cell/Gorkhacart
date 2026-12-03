"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, Check } from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";

export interface BulkActionItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  variant?: "default" | "primary" | "destructive";
  onClick: (selectedIds: string[]) => void | Promise<void>;
  requiresConfirmation?: boolean;
  confirmationConfig?: {
    title: string;
    message: string;
    confirmText?: string;
    typedConfirmationPhrase?: string;
    severity?: "warning" | "danger" | "critical";
    consequences?: string[];
  };
}

export interface BulkActionBarProps {
  selectedCount: number;
  selectedIds?: string[] | Set<string>;
  totalCount?: number;
  onClearSelection: () => void;
  actions: BulkActionItem[];
  className?: string;
}

/**
 * Floating docked action bar for bulk operations across lists and data tables.
 * Appears when selectedCount > 0, supports keyboard shortcuts (Esc to deselect),
 * and provides built-in confirmation handling for dangerous bulk operations.
 */
export function BulkActionBar({
  selectedCount,
  selectedIds,
  totalCount,
  onClearSelection,
  actions,
  className = "",
}: BulkActionBarProps): React.JSX.Element | null {
  const [activePendingAction, setActivePendingAction] = useState<BulkActionItem | null>(null);
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);

  // Close on Escape key (guarded against clearing selection if a modal dialog is open)
  useEffect(() => {
    if (selectedCount === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activePendingAction) return;
        if (
          typeof document !== "undefined" &&
          document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open], .modal-open')
        ) {
          return;
        }
        onClearSelection();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCount, onClearSelection, activePendingAction]);

  if (selectedCount === 0) return null;

  const resolvedIds = selectedIds
    ? Array.from(selectedIds)
    : [];

  const handleActionClick = async (action: BulkActionItem) => {
    if (action.requiresConfirmation) {
      setActivePendingAction(action);
      return;
    }

    try {
      setLoadingActionId(action.id);
      await action.onClick(resolvedIds);
    } finally {
      setLoadingActionId(null);
    }
  };

  const handleConfirmPending = async () => {
    if (!activePendingAction) return;
    const action = activePendingAction;
    try {
      setLoadingActionId(action.id);
      await action.onClick(resolvedIds);
      setActivePendingAction(null);
    } finally {
      setLoadingActionId(null);
    }
  };

  const variantButtonStyles = {
    default: "bg-surface-secondary hover:bg-surface-primary text-text-primary border border-border-default",
    primary: "btn-primary-orange",
    destructive: "bg-accent-danger-solid hover:opacity-90 text-white",
  };

  return (
    <>
      <div
        role="region"
        aria-label="Bulk actions toolbar"
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex max-w-[92vw] items-center gap-3 rounded-2xl bg-surface-elevated px-5 py-3 text-text-primary shadow-2xl backdrop-blur-md transition-all duration-200 ease-out border border-border-default ${className}`}
      >
        {/* Selection Count Badge */}
        <div className="flex items-center gap-2 pr-2 border-r border-border-default">
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-primary text-white text-[11px] font-bold">
            <Check className="h-3 w-3 stroke-[3]" />
          </div>
          <span className="text-xs font-semibold whitespace-nowrap">
            {selectedCount} {selectedCount === 1 ? "item" : "items"} selected
            {totalCount !== undefined ? ` of ${totalCount}` : ""}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {actions.map((act) => {
            const isLoading = loadingActionId === act.id;
            const btnStyle = variantButtonStyles[act.variant || "default"];

            return (
              <button
                key={act.id}
                type="button"
                disabled={isLoading}
                onClick={() => handleActionClick(act)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${btnStyle}`}
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  act.icon
                )}
                {act.label}
              </button>
            );
          })}
        </div>

        {/* Clear Selection / Deselect All */}
        <div className="pl-2 border-l border-border-default">
          <button
            type="button"
            onClick={onClearSelection}
            title="Deselect all (Esc)"
            aria-label="Clear selection"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-text-muted hover:bg-surface-elevated hover:text-text-primary transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Confirmation Dialog if required */}
      {activePendingAction && activePendingAction.confirmationConfig && (
        <ConfirmDialog
          isOpen={true}
          onClose={() => setActivePendingAction(null)}
          onConfirm={handleConfirmPending}
          title={activePendingAction.confirmationConfig.title}
          message={activePendingAction.confirmationConfig.message}
          consequences={activePendingAction.confirmationConfig.consequences}
          confirmLabel={activePendingAction.confirmationConfig.confirmText}
          severity={activePendingAction.confirmationConfig.severity || (activePendingAction.variant === "destructive" ? "danger" : "warning")}
          requireTypedConfirmation={Boolean(activePendingAction.confirmationConfig.typedConfirmationPhrase)}
          typedPhrase={activePendingAction.confirmationConfig.typedConfirmationPhrase}
          isLoading={loadingActionId === activePendingAction.id}
        />
      )}
    </>
  );
}
