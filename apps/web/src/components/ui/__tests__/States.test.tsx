import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { EmptyState, NoResultsState, LoadingState, ErrorState } from "../States";

describe("State views (Feature 5)", () => {
  describe("EmptyState", () => {
    it("renders empty state with title, description, and actions", () => {
      const handleCreate = vi.fn();
      render(
        <EmptyState
          title="No Products Found"
          description="You haven't listed any items in this marketplace category."
          primaryAction={{
            label: "Create Product",
            onClick: handleCreate,
          }}
          secondaryAction={{
            label: "Documentation",
            href: "/docs",
          }}
        />
      );

      expect(screen.getByText("No Products Found")).toBeDefined();
      expect(
        screen.getByText("You haven't listed any items in this marketplace category.")
      ).toBeDefined();

      const primaryBtn = screen.getByRole("button", { name: /Create Product/i });
      fireEvent.click(primaryBtn);
      expect(handleCreate).toHaveBeenCalledTimes(1);

      const docLink = screen.getByRole("link", { name: /Documentation/i });
      expect(docLink.getAttribute("href")).toBe("/docs");
    });
  });

  describe("NoResultsState", () => {
    it("renders no results message and handles filter reset", () => {
      const handleClear = vi.fn();
      render(
        <NoResultsState
          query="Yak Cheese"
          activeFilterCount={3}
          onClearFilters={handleClear}
        />
      );

      expect(screen.getByText('No results for "Yak Cheese"')).toBeDefined();
      expect(
        screen.getByText(/removing some of the 3 active filters/i)
      ).toBeDefined();

      const clearBtn = screen.getByRole("button", { name: /Clear all filters/i });
      fireEvent.click(clearBtn);
      expect(handleClear).toHaveBeenCalledTimes(1);
    });
  });

  describe("LoadingState", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("renders loading message and handles timeout retry trigger", () => {
      const handleRetry = vi.fn();
      render(
        <LoadingState
          message="Fetching order history..."
          timeoutMs={3000}
          onRetry={handleRetry}
        />
      );

      expect(screen.getByText("Fetching order history...")).toBeDefined();

      // Advance timer past timeout
      act(() => {
        vi.advanceTimersByTime(3500);
      });

      expect(
        screen.getByText("This request is taking longer than usual.")
      ).toBeDefined();

      const retryBtn = screen.getByRole("button", { name: /Retry Request/i });
      fireEvent.click(retryBtn);
      expect(handleRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe("ErrorState", () => {
    it("renders error message and executes onRetry callback", () => {
      const handleRetry = vi.fn();
      render(
        <ErrorState
          title="Server Connection Error"
          error={new Error("Failed to fetch order records from API")}
          onRetry={handleRetry}
          resetLabel="Reconnect"
        />
      );

      expect(screen.getByText("Server Connection Error")).toBeDefined();
      expect(
        screen.getByText("Failed to fetch order records from API")
      ).toBeDefined();

      const retryBtn = screen.getByRole("button", { name: /Reconnect/i });
      fireEvent.click(retryBtn);
      expect(handleRetry).toHaveBeenCalledTimes(1);
    });
  });
});
