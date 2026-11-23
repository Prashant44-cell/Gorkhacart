import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

// Throwing child component for testing
const ThrowingComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error("Simulated rendering explosion");
  }
  return <div>Normal Content Loaded</div>;
};

describe("ErrorBoundary component", () => {
  // Suppress console.error in tests for expected throws
  let consoleSpy: any;
  beforeEach(() => {
    consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it("renders children when no error occurs", () => {
    render(
      <ErrorBoundary>
        <div>Safe Child Content</div>
      </ErrorBoundary>
    );

    expect(screen.getByText("Safe Child Content")).toBeDefined();
  });

  it("catches render errors and displays Gorkhacart recovery UI", () => {
    render(
      <ErrorBoundary sectionName="Order Summary">
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(
      screen.getByText("Something went wrong loading this section")
    ).toBeDefined();
    expect(screen.getByText(/Gorkhacart Shield/)).toBeDefined();
    expect(screen.getByText(/Section: Order Summary/)).toBeDefined();
    expect(
      screen.getByText("Simulated rendering explosion")
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /Try Again/i })
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: /Return to Home/i })
    ).toBeDefined();
  });

  it("calls onError callback when error is caught", () => {
    const onError = vi.fn();

    render(
      <ErrorBoundary onError={onError}>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(onError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ componentStack: expect.any(String) })
    );
  });

  it("resets boundary when Try Again button is clicked", () => {
    const onReset = vi.fn();

    let shouldThrow = true;
    const { rerender } = render(
      <ErrorBoundary onReset={onReset}>
        <ThrowingComponent shouldThrow={shouldThrow} />
      </ErrorBoundary>
    );

    expect(
      screen.getByText("Something went wrong loading this section")
    ).toBeDefined();

    // Fix the condition before clicking try again
    shouldThrow = false;
    rerender(
      <ErrorBoundary onReset={onReset}>
        <ThrowingComponent shouldThrow={shouldThrow} />
      </ErrorBoundary>
    );

    const tryAgainBtn = screen.getByRole("button", { name: /Try Again/i });
    fireEvent.click(tryAgainBtn);

    expect(onReset).toHaveBeenCalled();
    expect(screen.getByText("Normal Content Loaded")).toBeDefined();
  });

  it("renders custom fallback function when provided", () => {
    const fallbackFn = vi.fn(({ error, reset }) => (
      <div>
        <p>Custom Fallback: {error.message}</p>
        <button onClick={reset}>Reset Custom</button>
      </div>
    ));

    render(
      <ErrorBoundary fallback={fallbackFn}>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(
      screen.getByText("Custom Fallback: Simulated rendering explosion")
    ).toBeDefined();
    expect(fallbackFn).toHaveBeenCalled();
  });
});
