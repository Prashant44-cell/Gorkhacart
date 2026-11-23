import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import NotFound from "@/app/not-found";
import ErrorBoundary from "@/app/error";
import GlobalError from "@/app/global-error";

const mockBack = vi.fn();
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    back: mockBack,
    push: mockPush,
  }),
}));

describe("Custom 404 & Error Boundaries (Feature 17)", () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockPush.mockClear();
  });

  describe("NotFound Page (apps/web/src/app/not-found.tsx)", () => {
    it("renders branded 404 heading, quick search, and recovery actions", () => {
      render(<NotFound />);

      expect(screen.getByText("We Couldn't Find That Page")).toBeDefined();
      expect(screen.getByPlaceholderText(/Search gadgets, clothing, Made in Nepal/i)).toBeDefined();
      expect(screen.getByRole("button", { name: /Go Back to Previous Page/i })).toBeDefined();
      expect(screen.getByRole("link", { name: /Return to Storefront Home/i })).toBeDefined();
    });

    it("triggers router.back when Go Back button is clicked", () => {
      render(<NotFound />);

      const backBtn = screen.getByRole("button", { name: /Go Back to Previous Page/i });
      fireEvent.click(backBtn);

      expect(mockBack).toHaveBeenCalled();
    });
  });

  describe("ErrorBoundary (apps/web/src/app/error.tsx)", () => {
    it("renders bilingual error message and error reference digest", () => {
      const mockReset = vi.fn();
      const mockError = Object.assign(new Error("Database connection timeout"), {
        digest: "ERR_DB_TIMEOUT_408",
      });

      render(<ErrorBoundary error={mockError} reset={mockReset} />);

      expect(screen.getByText("Something Went Wrong")).toBeDefined();
      expect(
        screen.getByText("माफ गर्नुहोस्, पृष्ठ लोड गर्दा अप्रत्याशित त्रुटि देखा पर्यो।")
      ).toBeDefined();
      expect(screen.getByText("ERR_DB_TIMEOUT_408")).toBeDefined();

      const retryBtn = screen.getByRole("button", { name: /Try Again/i });
      fireEvent.click(retryBtn);
      expect(mockReset).toHaveBeenCalledTimes(1);
    });
  });

  describe("GlobalError (apps/web/src/app/global-error.tsx)", () => {
    it("renders root fatal error shell with reload action", () => {
      const mockReset = vi.fn();
      const mockError = new Error("Root hydration failed");

      render(<GlobalError error={mockError} reset={mockReset} />);

      expect(screen.getByText("Application Failed to Initialize")).toBeDefined();
      expect(
        screen.getByText("माफ गर्नुहोस्, अनुप्रयोग सुरु गर्न सकिएन।")
      ).toBeDefined();

      const reloadBtn = screen.getByRole("button", { name: /Reload Application/i });
      fireEvent.click(reloadBtn);
      expect(mockReset).toHaveBeenCalledTimes(1);
    });
  });
});
