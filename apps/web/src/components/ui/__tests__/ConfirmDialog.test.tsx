import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ConfirmDialog } from "../ConfirmDialog";

describe("ConfirmDialog component (Feature 19)", () => {
  it("does not render when isOpen is false", () => {
    const { container } = render(
      <ConfirmDialog
        isOpen={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Cancel Order"
        message="Are you sure you want to cancel this order?"
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders standard confirmation dialog with title, message, and consequence bullets", () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Cancel Order #GK-9821"
        message="This action will cancel the pending order and notify logistics."
        consequences={[
          "Inventory will be restored to warehouse",
          "Customer will receive a full refund via eSewa",
        ]}
        confirmLabel="Confirm Cancellation"
      />
    );

    expect(screen.getByText("Cancel Order #GK-9821")).toBeDefined();
    expect(
      screen.getByText("This action will cancel the pending order and notify logistics.")
    ).toBeDefined();
    expect(screen.getByText("Inventory will be restored to warehouse")).toBeDefined();
    expect(
      screen.getByText("Customer will receive a full refund via eSewa")
    ).toBeDefined();
  });

  it("calls onConfirm when confirm CTA is clicked", async () => {
    const handleConfirm = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={handleConfirm}
        title="Confirm Order"
        message="Proceed with order confirmation?"
        confirmLabel="Confirm Now"
      />
    );

    const confirmBtn = screen.getByRole("button", { name: "Confirm Now" });
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Cancel button is clicked", () => {
    const handleClose = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={vi.fn()}
        title="Confirm Order"
        message="Proceed with order confirmation?"
        cancelLabel="Cancel"
      />
    );

    const cancelBtn = screen.getByRole("button", { name: /^Cancel$/i });
    fireEvent.click(cancelBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape key press", () => {
    const handleClose = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={vi.fn()}
        title="Delete Item"
        message="Are you sure?"
      />
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  describe("Tier 2: Critical Typed Confirmation", () => {
    it("strictly disables confirm CTA until exact typed phrase is entered", async () => {
      const handleConfirm = vi.fn();
      render(
        <ConfirmDialog
          isOpen={true}
          onClose={vi.fn()}
          onConfirm={handleConfirm}
          title="Permanently Delete Shop"
          message="All listed products, orders, and earnings will be permanently erased."
          severity="critical"
          requireTypedConfirmation={true}
          typedPhrase="DELETE"
          confirmLabel="Permanently Delete"
        />
      );

      const confirmBtn = screen.getByRole("button", { name: /Permanently Delete/i });
      const input = screen.getByPlaceholderText('Type "DELETE" to confirm');

      // Button is initially disabled
      expect(confirmBtn.getAttribute("disabled")).toBeDefined();
      fireEvent.click(confirmBtn);
      expect(handleConfirm).not.toHaveBeenCalled();

      // Type partial or wrong phrase
      fireEvent.change(input, { target: { value: "del" } });
      expect(confirmBtn.getAttribute("disabled")).toBeDefined();
      fireEvent.click(confirmBtn);
      expect(handleConfirm).not.toHaveBeenCalled();

      // Type lowercase phrase when uppercase is expected
      fireEvent.change(input, { target: { value: "delete" } });
      expect(confirmBtn.getAttribute("disabled")).toBeDefined();
      fireEvent.click(confirmBtn);
      expect(handleConfirm).not.toHaveBeenCalled();

      // Type exact matching phrase
      fireEvent.change(input, { target: { value: "DELETE" } });
      expect(confirmBtn.getAttribute("disabled")).toBeNull();

      await act(async () => {
        fireEvent.click(confirmBtn);
      });
      expect(handleConfirm).toHaveBeenCalledTimes(1);
    });

    it("locks against rapid double-clicks using synchronous isSubmittingRef (Finding 4)", async () => {
      let resolveConfirm: () => void = () => {};
      const pendingPromise = new Promise<void>((res) => {
        resolveConfirm = res;
      });
      const handleConfirm = vi.fn().mockImplementation(() => pendingPromise);

      render(
        <ConfirmDialog
          isOpen={true}
          onClose={vi.fn()}
          onConfirm={handleConfirm}
          title="Delete Product"
          message="Are you sure you want to delete this product?"
          confirmLabel="Delete"
        />
      );

      const confirmBtn = screen.getByRole("button", { name: "Delete" });

      // Simulate rapid successive clicks within the same synchronous tick
      fireEvent.click(confirmBtn);
      fireEvent.click(confirmBtn);
      fireEvent.click(confirmBtn);

      expect(handleConfirm).toHaveBeenCalledTimes(1);

      // Clean up unresolved promise
      await act(async () => {
        resolveConfirm();
      });
    });
  });
});
