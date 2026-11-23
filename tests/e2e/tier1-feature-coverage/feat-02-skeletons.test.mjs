import { describe, it, assert, assertEqual, assertIncludes } from "../harness/assertions.mjs";
import { createSkeletonDescriptor } from "../harness/models.mjs";

describe("Tier 1 - Feature 02: Skeleton Loaders", () => {
  it("TC-02.1: Generates table skeleton with correct rows, columns, and shimmer animation", () => {
    const skeleton = createSkeletonDescriptor("table", { count: 6, columns: 4 });
    assertEqual(skeleton.variant, "table");
    assertEqual(skeleton.rows, 6);
    assertEqual(skeleton.columns, 4);
    assertIncludes(skeleton.shimmerClass, "animate-shimmer", "Must contain CSS shimmer animation class");
    assertEqual(skeleton.renderNodes.length, 6, "Must render exactly 6 rows");
    assertEqual(skeleton.renderNodes[0].cells.length, 4, "Each row must render 4 cells");
  });

  it("TC-02.2: Renders card skeleton with avatar and typography lines", () => {
    const skeleton = createSkeletonDescriptor("card", { count: 3 });
    assertEqual(skeleton.variant, "card");
    assertEqual(skeleton.count, 3);
    assertIncludes(skeleton.elements, "avatar");
    assertIncludes(skeleton.elements, "title");
    assertIncludes(skeleton.elements, "description");
  });

  it("TC-02.3: Provides WCAG accessibility loading cues (aria-busy and aria-hidden)", () => {
    const tableSkeleton = createSkeletonDescriptor("table");
    const formSkeleton = createSkeletonDescriptor("form");

    assertEqual(tableSkeleton.aria["aria-busy"], "true", "Skeleton must declare aria-busy");
    assertEqual(tableSkeleton.aria["aria-hidden"], "true", "Visual skeleton must be aria-hidden for screen readers");
    assertEqual(formSkeleton.aria["aria-busy"], "true");
  });

  it("TC-02.4: Form skeleton models label and input placeholders for required fields", () => {
    const formSkeleton = createSkeletonDescriptor("form", { count: 5 });
    assertEqual(formSkeleton.variant, "form");
    assertEqual(formSkeleton.fields, 5);
    assertEqual(formSkeleton.hasLabels, true);
    assertEqual(formSkeleton.hasInputBoxes, true);
  });

  it("TC-02.5: Dashboard skeleton provides 4 KPI stat cards and 2 chart skeletons", () => {
    const dashSkeleton = createSkeletonDescriptor("dashboard");
    assertEqual(dashSkeleton.variant, "dashboard");
    assertEqual(dashSkeleton.kpiCards, 4, "Dashboard must model 4 metric card placeholders");
    assertEqual(dashSkeleton.chartBoxes, 2, "Dashboard must model 2 analytics chart boxes");
  });
});
