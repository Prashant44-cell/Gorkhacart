import { describe, it, assert, assertEqual, assertDeepEqual } from "../harness/assertions.mjs";
import { createAutosaveEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 06: Autosave Functionality", () => {
  it("TC-06.1: Tracks dirty state when form data is modified from baseline", () => {
    const initial = { title: "Original Title", price: 1000 };
    const autosave = createAutosaveEngine({ initialData: initial, onSave: async () => {}, debounceMs: 50 });

    assertEqual(autosave.isDirty(), false, "Initially pristine / not dirty");
    assertEqual(autosave.getStatus(), "idle");

    autosave.updateData({ title: "Updated Title", price: 1000 });
    assertEqual(autosave.isDirty(), true, "Dirty after value change");
    assertEqual(autosave.getStatus(), "dirty");

    autosave.updateData({ title: "Original Title", price: 1000 });
    assertEqual(autosave.isDirty(), false, "Pristine after restoring original values");
  });

  it("TC-06.2: Debounces save execution and transitions from dirty -> saving -> saved", async () => {
    const initial = { notes: "Draft note" };
    let savedPayload = null;
    const autosave = createAutosaveEngine({
      initialData: initial,
      debounceMs: 25,
      onSave: async (data) => {
        savedPayload = data;
      },
    });

    autosave.updateData({ notes: "Draft note edited" });
    assertEqual(autosave.getStatus(), "dirty");

    // Wait for debounce timer to fire
    await new Promise((r) => setTimeout(r, 60));

    assertEqual(autosave.getStatus(), "saved", "Transitions to saved status");
    assertEqual(savedPayload.notes, "Draft note edited", "Saved payload received");
    assertEqual(autosave.isDirty(), false, "Form is clean after save");
  });

  it("TC-06.3: Blocks navigation safely when form is dirty or in saving state", () => {
    const autosave = createAutosaveEngine({ initialData: { sku: "GK-01" }, onSave: async () => {} });
    assertEqual(autosave.canNavigateSafely(), true, "Safe to navigate when idle");

    autosave.updateData({ sku: "GK-02" });
    assertEqual(autosave.canNavigateSafely(), false, "Navigation blocked when dirty");
  });

  it("TC-06.4: Recovers draft changes from storage on re-mount", () => {
    const initial = { category: "Tea" };
    const autosave = createAutosaveEngine({
      initialData: initial,
      storageKey: "gk_draft_prod_1",
      onSave: async () => {},
    });

    autosave.updateData({ category: "Organic Tea" });
    const recovered = autosave.recoverFromDraft();
    assertEqual(recovered, true, "Draft recovered from storage");
    assertEqual(autosave.getData().category, "Organic Tea");
  });

  it("TC-06.5: FlushSaveNow bypasses debounce timer and forces immediate sync", async () => {
    let saved = false;
    const autosave = createAutosaveEngine({
      initialData: { stock: 10 },
      debounceMs: 5000, // Large debounce window
      onSave: async () => {
        saved = true;
      },
    });

    autosave.updateData({ stock: 15 });
    assertEqual(saved, false);
    await autosave.flushSaveNow();
    assertEqual(saved, true, "Flushed immediately without waiting 5000ms");
    assertEqual(autosave.getStatus(), "saved");
  });
});
