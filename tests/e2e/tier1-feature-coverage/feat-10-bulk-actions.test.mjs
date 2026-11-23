import { describe, it, assert, assertEqual, assertDeepEqual } from "../harness/assertions.mjs";
import { createBulkListEngine } from "../harness/models.mjs";

const sampleItems = [
  { id: "ord_1", status: "pending" },
  { id: "ord_2", status: "pending" },
  { id: "ord_3", status: "pending" },
  { id: "ord_4", status: "dispatched" },
];

describe("Tier 1 - Feature 10: Bulk Actions on Lists", () => {
  it("TC-10.1: Calculates tri-state master checkbox (unchecked, indeterminate, checked)", () => {
    const list = createBulkListEngine(sampleItems);
    assertEqual(list.getMasterCheckboxState(), "unchecked", "Initial state unchecked");

    list.toggleItem("ord_1");
    assertEqual(list.getMasterCheckboxState(), "indeterminate", "1 selected -> indeterminate");

    list.selectAll();
    assertEqual(list.getMasterCheckboxState(), "checked", "All selected -> checked");

    list.deselectAll();
    assertEqual(list.getMasterCheckboxState(), "unchecked", "Deselect all -> unchecked");
  });

  it("TC-10.2: Floating BulkActionBar displays selected count when selection > 0", () => {
    const list = createBulkListEngine(sampleItems);
    assertEqual(list.isActionBarVisible(), false);

    list.toggleItem("ord_2");
    list.toggleItem("ord_3");
    assertEqual(list.isActionBarVisible(), true, "Action bar visible with active selection");
    assertEqual(list.getSelectedCount(), 2, "Selected count is 2");

    list.deselectAll();
    assertEqual(list.isActionBarVisible(), false, "Action bar hides when selection is empty");
  });

  it("TC-10.3: Executes batch status updates across selected items and clears selection", () => {
    const list = createBulkListEngine(sampleItems);
    list.toggleItem("ord_1");
    list.toggleItem("ord_2");

    const updated = list.batchUpdateStatus("cancelled");
    assertEqual(updated.find((i) => i.id === "ord_1").status, "cancelled");
    assertEqual(updated.find((i) => i.id === "ord_2").status, "cancelled");
    assertEqual(updated.find((i) => i.id === "ord_3").status, "pending", "Unselected item untouched");
    assertEqual(list.getSelectedCount(), 0, "Selection cleared after batch operation");
  });

  it("TC-10.4: Executes batch deletion removing selected items and clearing selection", () => {
    const list = createBulkListEngine(sampleItems);
    list.toggleItem("ord_4");

    const remaining = list.batchDelete();
    assertEqual(remaining.length, 3);
    assertEqual(remaining.some((i) => i.id === "ord_4"), false, "Deleted item removed");
    assertEqual(list.getSelectedCount(), 0);
  });

  it("TC-10.5: Toggling row selection twice restores unselected state", () => {
    const list = createBulkListEngine(sampleItems);
    list.toggleItem("ord_1");
    assertEqual(list.isItemSelected("ord_1"), true);
    list.toggleItem("ord_1");
    assertEqual(list.isItemSelected("ord_1"), false);
    assertEqual(list.getSelectedCount(), 0);
  });
});
