import { describe, it, assert, assertEqual } from "../harness/assertions.mjs";
import { createUiStateResolver } from "../harness/models.mjs";

describe("Tier 1 - Feature 05: Proper Loading, Empty & No-Result States", () => {
  it("TC-05.1: Resolves loading state with spinner when loading is true", () => {
    const res = createUiStateResolver({ loading: true, error: null, data: null, filterActive: false });
    assertEqual(res.state, "loading");
    assertEqual(res.showSpinner, true);
    assertEqual(res.hasAction, false);
  });

  it("TC-05.2: Resolves empty state with 'Create' CTA when catalog has zero records", () => {
    const res = createUiStateResolver({ loading: false, error: null, data: [], filterActive: false });
    assertEqual(res.state, "empty");
    assertEqual(res.hasAction, true);
    assertEqual(res.actionType, "create");
    assertEqual(res.actionLabel, "Create New");
  });

  it("TC-05.3: Resolves no-results state with 'Clear Filters' CTA when filter returns 0 items", () => {
    const res = createUiStateResolver({ loading: false, error: null, data: [], filterActive: true });
    assertEqual(res.state, "no-results");
    assertEqual(res.hasAction, true);
    assertEqual(res.actionType, "clear-filters");
    assertEqual(res.actionLabel, "Clear Filters");
  });

  it("TC-05.4: Resolves error state with 'Retry' CTA when data fetch fails", () => {
    const err = new Error("Gateway Timeout connecting to PostgreSQL");
    const res = createUiStateResolver({ loading: false, error: err, data: null, filterActive: false });
    assertEqual(res.state, "error");
    assertEqual(res.hasAction, true);
    assertEqual(res.actionType, "retry");
    assertEqual(res.actionLabel, "Try Again");
    assertEqual(res.message, "Gateway Timeout connecting to PostgreSQL");
  });

  it("TC-05.5: Resolves content state when data array is non-empty", () => {
    const data = [{ id: "prod_1", title: "Khukuri" }];
    const res = createUiStateResolver({ loading: false, error: null, data, filterActive: false });
    assertEqual(res.state, "content");
    assertEqual(res.hasAction, false);
    assertEqual(res.data.length, 1);
  });
});
