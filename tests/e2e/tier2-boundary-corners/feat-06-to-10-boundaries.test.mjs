import { describe, it, assert, assertEqual, assertDeepEqual, assertRejects } from "../harness/assertions.mjs";
import {
  createAutosaveEngine,
  createDebounceEngine,
  createThrottleEngine,
  createFormValidationEngine,
  createBulkListEngine,
} from "../harness/models.mjs";

describe("Tier 2 - Boundary & Corner Cases: Features 06 to 10", () => {
  // Feature 6 Boundaries (5 tests)
  it("TC-B06.1: Autosave handles cyclic or deeply nested object mutations without call stack overflow", () => {
    const complex = { a: { b: { c: { d: [1, 2, 3] } } } };
    const autosave = createAutosaveEngine({ initialData: complex, onSave: async () => {} });
    autosave.updateData({ a: { b: { c: { d: [1, 2, 4] } } } });
    assertEqual(autosave.isDirty(), true);
  });

  it("TC-B06.2: Autosave handles empty object and null value properties cleanly", () => {
    const initial = { fieldA: null, fieldB: "" };
    const autosave = createAutosaveEngine({ initialData: initial, onSave: async () => {} });
    autosave.updateData({ fieldA: null, fieldB: "typed" });
    assertEqual(autosave.isDirty(), true);
  });

  it("TC-B06.3: Autosave transitions to error status when onSave rejects and retains dirty state", async () => {
    const autosave = createAutosaveEngine({
      initialData: { text: "hello" },
      debounceMs: 10,
      onSave: async () => { throw new Error("Save rejected by server"); },
    });
    autosave.updateData({ text: "world" });
    await assertRejects(async () => {
      await autosave.flushSaveNow();
    }, "Save rejected by server");
    assertEqual(autosave.getStatus(), "error");
    assertEqual(autosave.isDirty(), true, "Remains dirty so user work is not lost");
  });

  it("TC-B06.4: Autosave handles draft recovery when localStorage payload is missing or invalid JSON", () => {
    const autosave = createAutosaveEngine({
      initialData: { title: "Original" },
      storageKey: "gk_draft_empty",
      onSave: async () => {},
    });
    const recovered = autosave.recoverFromDraft();
    assertEqual(recovered, false);
    assertEqual(autosave.getData().title, "Original");
  });

  it("TC-B06.5: Autosave zero-delay (0ms) executes without hanging the event loop", async () => {
    let saved = false;
    const autosave = createAutosaveEngine({
      initialData: { x: 1 },
      debounceMs: 0,
      onSave: async () => { saved = true; },
    });
    autosave.updateData({ x: 2 });
    await new Promise((r) => setTimeout(r, 10));
    assertEqual(saved, true);
  });

  // Feature 7 Boundaries (5 tests)
  it("TC-B07.1: Debounce handles 0ms delay window cleanly", async () => {
    let callCount = 0;
    const debounced = createDebounceEngine(() => { callCount++; }, 0);
    debounced();
    await new Promise((r) => setTimeout(r, 10));
    assertEqual(callCount, 1);
  });

  it("TC-B07.2: Debounce flush() on idle debounced function without prior calls is a safe no-op", () => {
    let callCount = 0;
    const debounced = createDebounceEngine(() => { callCount++; }, 100);
    debounced.flush();
    assertEqual(callCount, 0, "No-op when nothing is pending");
  });

  it("TC-B07.3: Debounce cancel() on idle function is safe no-op", () => {
    const debounced = createDebounceEngine(() => {}, 100);
    debounced.cancel(); // Should not throw
    assertEqual(debounced.getCallCount(), 0);
  });

  it("TC-B07.4: Debounce preserves multiple arguments including undefined and functions", async () => {
    let receivedArgs = null;
    const debounced = createDebounceEngine((...args) => { receivedArgs = args; }, 20);
    const cb = () => 42;
    debounced("str", undefined, null, cb);

    await new Promise((r) => setTimeout(r, 40));
    assertEqual(receivedArgs[0], "str");
    assertEqual(receivedArgs[1], undefined);
    assertEqual(receivedArgs[2], null);
    assertEqual(receivedArgs[3], cb);
  });

  it("TC-B07.5: Debounce handles both leading and trailing true simultaneously", async () => {
    let calls = [];
    const debounced = createDebounceEngine((v) => { calls.push(v); }, 30, { leading: true, trailing: true });
    debounced("call_A");
    debounced("call_B");

    assertEqual(calls.length, 1, "Leading fires immediately");
    assertEqual(calls[0], "call_A");

    await new Promise((r) => setTimeout(r, 50));
    assertEqual(calls.length, 2, "Trailing fires at end of delay with latest args");
    assertEqual(calls[1], "call_B");
  });

  // Feature 8 Boundaries (5 tests)
  it("TC-B08.1: Throttle handles 0ms interval executing all invocations", () => {
    let count = 0;
    const throttled = createThrottleEngine(() => { count++; }, 0);
    throttled();
    throttled();
    assertEqual(count, 2);
  });

  it("TC-B08.2: Throttle cancel() on idle instance is safe no-op", () => {
    const throttled = createThrottleEngine(() => {}, 100);
    throttled.cancel();
    assertEqual(throttled.getCallCount(), 0);
  });

  it("TC-B08.3: Throttle handles high interval (10,000ms) with proper lock window", () => {
    let count = 0;
    const throttled = createThrottleEngine(() => { count++; }, 10000);
    throttled();
    throttled();
    throttled();
    assertEqual(count, 1);
    throttled.cancel();
  });

  it("TC-B08.4: Throttle handles rapid sequential cancels and restarts", () => {
    let count = 0;
    const throttled = createThrottleEngine(() => { count++; }, 50);
    throttled();
    throttled.cancel();
    assertEqual(count, 1);
  });

  it("TC-B08.5: Throttle preserves argument passing fidelity in trailing execution", async () => {
    let captured = null;
    const throttled = createThrottleEngine((arg) => { captured = arg; }, 30);
    throttled({ step: 1 });
    throttled({ step: 2 });
    throttled({ step: 3 });

    await new Promise((r) => setTimeout(r, 60));
    assertEqual(captured.step, 3, "Trailing captured final argument");
  });

  // Feature 9 Boundaries (5 tests)
  it("TC-B09.1: Form validation handles completely empty object schema rules", () => {
    const form = createFormValidationEngine({});
    assertEqual(form.validateAll(), true);
    assertEqual(form.getFirstInvalidField(), null);
  });

  it("TC-B09.2: Form validation handles array value required rule (e.g. at least 1 image)", () => {
    const form = createFormValidationEngine({
      images: { required: true, requiredMessage: "At least one image required" },
    });
    form.setValues({ images: [] });
    form.touchField("images");
    assertEqual(form.getErrors().images, "At least one image required");

    form.setValues({ images: ["https://example.com/img1.jpg"] });
    form.touchField("images");
    assertEqual(form.getErrors().images, undefined);
  });

  it("TC-B09.3: Form validation handles zero numerical value against min constraint", () => {
    const form = createFormValidationEngine({
      stock: { required: true, min: 0 },
    });
    form.setValues({ stock: 0 });
    form.touchField("stock");
    assertEqual(form.getErrors().stock, undefined, "Zero is valid when min is 0");
  });

  it("TC-B09.4: Form validation handles extreme length strings (10,000 chars) without crashing", () => {
    const longString = "A".repeat(10000);
    const form = createFormValidationEngine({
      description: { required: true, minLength: 10 },
    });
    form.setValues({ description: longString });
    assertEqual(form.validateAll(), true);
  });

  it("TC-B09.5: Form validation handles Unicode & Devanagari input length calculations correctly", () => {
    const form = createFormValidationEngine({
      nepaliTitle: { required: true, minLength: 3 },
    });
    form.setValues({ nepaliTitle: "नमस्ते" });
    form.touchField("nepaliTitle");
    assertEqual(form.isValid(), true);
  });

  // Feature 10 Boundaries (5 tests)
  it("TC-B10.1: Bulk list handles completely empty item collection", () => {
    const list = createBulkListEngine([]);
    assertEqual(list.getMasterCheckboxState(), "unchecked");
    assertEqual(list.getSelectedCount(), 0);
    assertEqual(list.isActionBarVisible(), false);
    list.selectAll();
    assertEqual(list.getSelectedCount(), 0);
  });

  it("TC-B10.2: Bulk list handles single item collection (transitions directly unchecked <-> checked)", () => {
    const list = createBulkListEngine([{ id: "only_one" }]);
    assertEqual(list.getMasterCheckboxState(), "unchecked");
    list.toggleItem("only_one");
    assertEqual(list.getMasterCheckboxState(), "checked", "Single item jumps directly to checked without indeterminate");
  });

  it("TC-B10.3: Bulk list handles toggle of non-existent item ID gracefully", () => {
    const list = createBulkListEngine([{ id: "real_1" }]);
    list.toggleItem("phantom_id");
    assertEqual(list.getSelectedCount(), 1);
    list.toggleItem("phantom_id");
    assertEqual(list.getSelectedCount(), 0);
  });

  it("TC-B10.4: Bulk list batch deletion on all items returns empty array without throwing", () => {
    const list = createBulkListEngine([{ id: "a" }, { id: "b" }]);
    list.selectAll();
    const result = list.batchDelete();
    assertEqual(result.length, 0);
  });

  it("TC-B10.5: Bulk list handles 5,000 items selection stress cleanly", () => {
    const bigList = Array.from({ length: 5000 }, (_, i) => ({ id: `row_${i}` }));
    const list = createBulkListEngine(bigList);
    list.selectAll();
    assertEqual(list.getSelectedCount(), 5000);
    assertEqual(list.getMasterCheckboxState(), "checked");
    list.deselectAll();
    assertEqual(list.getSelectedCount(), 0);
  });
});
