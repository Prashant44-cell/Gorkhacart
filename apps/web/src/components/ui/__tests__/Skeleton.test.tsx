import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  Skeleton,
  TableSkeleton,
  CardSkeleton,
  DashboardSkeleton,
  ProfileSkeleton,
  FormSkeleton,
  ListSkeleton,
} from "../Skeleton";

describe("Skeleton component & presets", () => {
  it("renders base skeleton primitive with default rectangle variant", () => {
    const { container } = render(<Skeleton data-testid="base-skeleton" />);
    const el = container.querySelector('[data-testid="base-skeleton"]');
    expect(el).toBeDefined();
    expect(el?.className).toContain("animate-shimmer");
    expect(el?.className).toContain("rounded-md");
  });

  it("renders circle and text variants with appropriate classes", () => {
    const { container: circleContainer } = render(
      <Skeleton variant="circle" width={40} height={40} />
    );
    const circle = circleContainer.querySelector(".rounded-full");
    expect(circle).toBeDefined();
    expect(circle?.getAttribute("style")).toContain("width: 40px");
    expect(circle?.getAttribute("style")).toContain("height: 40px");

    const { container: textContainer } = render(
      <Skeleton variant="text" width="80%" />
    );
    const textEl = textContainer.querySelector(".h-4");
    expect(textEl).toBeDefined();
    expect(textEl?.getAttribute("style")).toContain("width: 80%");
  });

  it("renders TableSkeleton preset with specified rows and columns", () => {
    render(<TableSkeleton rows={4} columns={5} />);
    const tableRegion = screen.getByRole("status", { name: /Loading table data/i });
    expect(tableRegion).toBeDefined();

    // Check table headers and rows
    const rows = tableRegion.querySelectorAll("tbody tr");
    expect(rows.length).toBe(4);
    const firstRowCells = rows[0]?.querySelectorAll("td");
    expect(firstRowCells?.length).toBe(5);
  });

  it("renders CardSkeleton preset with custom count", () => {
    render(<CardSkeleton count={3} columns={3} />);
    const cardRegion = screen.getByRole("status", { name: /Loading cards/i });
    expect(cardRegion).toBeDefined();
    expect(cardRegion.children.length).toBe(3);
  });

  it("renders DashboardSkeleton with KPI cards and chart skeleton", () => {
    render(<DashboardSkeleton />);
    const dashRegion = screen.getByRole("status", { name: /Loading dashboard/i });
    expect(dashRegion).toBeDefined();
    // Has KPI grid + chart + table
    expect(dashRegion.children.length).toBe(3);
  });

  it("renders ProfileSkeleton with avatar and activity list", () => {
    render(<ProfileSkeleton />);
    const profileRegion = screen.getByRole("status", { name: /Loading profile/i });
    expect(profileRegion).toBeDefined();
    expect(profileRegion.querySelector(".rounded-full")).toBeDefined();
  });

  it("renders FormSkeleton with input field blocks", () => {
    render(<FormSkeleton fields={3} />);
    const formRegion = screen.getByRole("status", { name: /Loading form/i });
    expect(formRegion).toBeDefined();
  });

  it("renders ListSkeleton with row items", () => {
    render(<ListSkeleton count={4} />);
    const listRegion = screen.getByRole("status", { name: /Loading list/i });
    expect(listRegion).toBeDefined();
    expect(listRegion.children.length).toBe(4);
  });
});
