import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BulkActionBar, type BulkActionItem } from "../BulkActionBar";

describe("BulkActionBar component (Feature 10)", () => {
  const mockActions: BulkActionItem[] = [
    {
      id: "delete",
      label: "Delete Selected",
      variant: "destructive",
      onClick: vi.fn(),
    },
    {
      id: "archive",
      label: "Archive",
      variant: "default",
      onClick: vi.fn(),
    },
  ];

  it("does not render when selectedCount is 0", () => {
    const { container } = render(
      <BulkActionBar
        selectedCount={0}
        onClearSelection={vi.fn()}
        actions={mockActions}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders floating action bar with count and actions when items are selected", () => {
    render(
      <BulkActionBar
        selectedCount={3}
        totalCount={10}
        selectedIds={["1", "2", "3"]}
        onClearSelection={vi.fn()}
        actions={mockActions}
      />
    );

    expect(screen.getByText("3 items selected of 10")).toBeDefined();
    expect(screen.getByRole("button", { name: /Delete Selected/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /Archive/i })).toBeDefined();
  });

  it("invokes action onClick with selected IDs when clicked", () => {
    const handleDelete = vi.fn();
    const actions: BulkActionItem[] = [
      {
        id: "delete",
        label: "Delete",
        variant: "destructive",
        onClick: handleDelete,
      },
    ];

    render(
      <BulkActionBar
        selectedCount={2}
        selectedIds={["id-1", "id-2"]}
        onClearSelection={vi.fn()}
        actions={actions}
      />
    );

    const deleteBtn = screen.getByRole("button", { name: /Delete/i });
    fireEvent.click(deleteBtn);

    expect(handleDelete).toHaveBeenCalledWith(["id-1", "id-2"]);
  });

  it("calls onClearSelection when clear button is clicked", () => {
    const handleClear = vi.fn();
    render(
      <BulkActionBar
        selectedCount={2}
        onClearSelection={handleClear}
        actions={mockActions}
      />
    );

    const clearBtn = screen.getByRole("button", { name: /Clear selection/i });
    fireEvent.click(clearBtn);
    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  it("clears selection when Escape key is pressed", () => {
    const handleClear = vi.fn();
    render(
      <BulkActionBar
        selectedCount={1}
        onClearSelection={handleClear}
        actions={mockActions}
      />
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  it("opens ConfirmDialog when an action requires confirmation", () => {
    const handleConfirmAction = vi.fn();
    const actionWithConfirm: BulkActionItem = {
      id: "bulk-purge",
      label: "Purge All",
      variant: "destructive",
      requiresConfirmation: true,
      confirmationConfig: {
        title: "Confirm Bulk Purge",
        message: "Are you sure you want to permanently delete selected records?",
        confirmText: "Yes, Purge",
      },
      onClick: handleConfirmAction,
    };

    render(
      <BulkActionBar
        selectedCount={2}
        selectedIds={["1", "2"]}
        onClearSelection={vi.fn()}
        actions={[actionWithConfirm]}
      />
    );

    // Click action button
    const purgeBtn = screen.getByRole("button", { name: /Purge All/i });
    fireEvent.click(purgeBtn);

    // Confirm dialog should appear
    expect(screen.getByText("Confirm Bulk Purge")).toBeDefined();
    expect(
      screen.getByText("Are you sure you want to permanently delete selected records?")
    ).toBeDefined();

    // Click confirm in dialog
    const confirmBtn = screen.getByRole("button", { name: /Yes, Purge/i });
    fireEvent.click(confirmBtn);

    expect(handleConfirmAction).toHaveBeenCalledWith(["1", "2"]);
  });

  it("does not clear selection on Escape when ConfirmDialog is open (Finding 2)", () => {
    const handleClear = vi.fn();
    const actionWithConfirm: BulkActionItem = {
      id: "bulk-delete",
      label: "Delete All",
      variant: "destructive",
      requiresConfirmation: true,
      confirmationConfig: {
        title: "Delete 5 items?",
        message: "This cannot be undone.",
      },
      onClick: vi.fn(),
    };

    render(
      <BulkActionBar
        selectedCount={5}
        selectedIds={["1", "2", "3", "4", "5"]}
        onClearSelection={handleClear}
        actions={[actionWithConfirm]}
      />
    );

    // Open confirmation dialog
    const deleteBtn = screen.getByRole("button", { name: /Delete All/i });
    fireEvent.click(deleteBtn);

    expect(screen.getByText("Delete 5 items?")).toBeDefined();

    // Press Escape to cancel the dialog
    fireEvent.keyDown(window, { key: "Escape" });

    // onClearSelection must NOT have been called
    expect(handleClear).not.toHaveBeenCalled();
  });

  it("does not clear selection on Escape when an external modal dialog is present in document", () => {
    const handleClear = vi.fn();

    // Create an external modal in DOM
    const modalEl = document.createElement("div");
    modalEl.setAttribute("role", "dialog");
    document.body.appendChild(modalEl);

    try {
      render(
        <BulkActionBar
          selectedCount={3}
          onClearSelection={handleClear}
          actions={mockActions}
        />
      );

      fireEvent.keyDown(window, { key: "Escape" });
      expect(handleClear).not.toHaveBeenCalled();
    } finally {
      document.body.removeChild(modalEl);
    }
  });
});
