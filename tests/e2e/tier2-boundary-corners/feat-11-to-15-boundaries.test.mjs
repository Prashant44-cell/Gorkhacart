import { describe, it, assert, assertEqual, assertDeepEqual, assertIncludes } from "../harness/assertions.mjs";
import {
  createDataTableEngine,
  createFilterEngine,
  createShortcutRegistry,
  createTierQuotaEngine,
  createOnboardingWizardEngine,
} from "../harness/models.mjs";

describe("Tier 2 - Boundary & Corner Cases: Features 11 to 15", () => {
  // Feature 11 Boundaries (5 tests)
  it("TC-B11.1: Data table handles completely empty dataset gracefully", () => {
    const table = createDataTableEngine([], [{ key: "id", header: "ID" }], 10);
    const p = table.getProcessedData();
    assertEqual(p.totalItems, 0);
    assertEqual(p.totalPages, 1);
    assertEqual(p.rows.length, 0);
  });

  it("TC-B11.2: Data table handles page out of bounds (e.g. page 99 on 10 items)", () => {
    const table = createDataTableEngine([{ id: 1 }, { id: 2 }], [{ key: "id", header: "ID" }], 5);
    table.setPage(99);
    const p = table.getProcessedData();
    assertEqual(p.rows.length, 0, "Out of bounds page returns empty slice safely");
  });

  it("TC-B11.3: Data table CSV export with empty columns exports safely without crashing", () => {
    const table = createDataTableEngine([{ id: 1 }], [], 10);
    const csv = table.exportCSV();
    assertEqual(typeof csv, "string");
    assert(csv.length <= 4, "Empty columns produces minimal empty newline string");
  });

  it("TC-B11.4: Data table CSV sanitizes formula injection characters (@, tab, newline) per CWE-1236", () => {
    const malicious = [
      { id: "@SUM(1+1)", name: "\tTabLeading", desc: "\rCarriageReturn" },
    ];
    const cols = [
      { key: "id", header: "ID" },
      { key: "name", header: "Name" },
      { key: "desc", header: "Desc" },
    ];
    const table = createDataTableEngine(malicious, cols, 10);
    const csv = table.exportCSV();
    assertIncludes(csv, '"\'@SUM(1+1)"', "Escapes @");
    assertIncludes(csv, '"\'\tTabLeading"', "Escapes tab");
  });

  it("TC-B11.5: Data table search query with special regex characters does not throw", () => {
    const data = [{ name: "Nepal (Bagmati) [Tech]*?+" }];
    const table = createDataTableEngine(data, [{ key: "name", header: "Name" }], 10);
    table.setSearch("[Tech]*?+");
    const p = table.getProcessedData();
    assertEqual(p.totalItems, 1);
  });

  // Feature 12 Boundaries (5 tests)
  it("TC-B12.1: Filter engine handles empty array value by removing filter", () => {
    const filter = createFilterEngine();
    filter.setFilter("categories", ["Books"]);
    filter.setFilter("categories", []); // Empty array
    assertEqual(filter.getFilters().categories, undefined, "Empty array removes filter key");
  });

  it("TC-B12.2: Filter engine handles numeric range with zero min (min: 0, max: 0)", () => {
    const filter = createFilterEngine();
    filter.setFilter("price", { min: 0, max: 0 });
    const qs = filter.serializeToQueryString();
    assertIncludes(qs, "price_min=0");
    assertIncludes(qs, "price_max=0");
  });

  it("TC-B12.3: Filter engine deserializes malformed or empty query string safely", () => {
    const filter = createFilterEngine();
    const result = filter.deserializeFromQueryString("");
    assertDeepEqual(result, {});
  });

  it("TC-B12.4: Filter engine handles special URL characters (spaces, %, ampersand) in filter values", () => {
    const filter = createFilterEngine();
    filter.setFilter("search", "Tea & Coffee 100%");
    const qs = filter.serializeToQueryString();
    const deserialized = filter.deserializeFromQueryString(qs);
    assertEqual(deserialized.search, "Tea & Coffee 100%");
  });

  it("TC-B12.5: Filter chips generation handles null or undefined values without crashing", () => {
    const filter = createFilterEngine();
    filter.setFilter("tag", null);
    assertEqual(filter.getFilterChips().length, 0);
  });

  // Feature 13 Boundaries (5 tests)
  it("TC-B13.1: Shortcuts registry handles unrecognized keys dispatch without errors", () => {
    const registry = createShortcutRegistry();
    const handled = registry.dispatch({ key: "F24" });
    assertEqual(handled, false);
  });

  it("TC-B13.2: Shortcuts registry handles uppercase vs lowercase key normalization", () => {
    const registry = createShortcutRegistry();
    let triggered = false;
    registry.register({
      key: "b",
      ctrl: true,
      action: () => { triggered = true; },
      description: "Bold",
    });
    const handled = registry.dispatch({ key: "B", ctrlKey: true });
    assertEqual(handled, true);
    assertEqual(triggered, true);
  });

  it("TC-B13.3: Shortcuts registry handles SELECT dropdown focus suppression", () => {
    const registry = createShortcutRegistry();
    let fired = false;
    registry.register({ key: "d", ctrl: true, action: () => { fired = true; }, description: "Delete" });
    const handled = registry.dispatch({ key: "d", ctrlKey: true, targetTagName: "SELECT" });
    assertEqual(handled, false);
    assertEqual(fired, false);
  });

  it("TC-B13.4: Shortcuts registry handles multiple modifiers simultaneously (Ctrl+Alt+Shift+Z)", () => {
    const registry = createShortcutRegistry();
    let triggered = false;
    registry.register({
      key: "z",
      ctrl: true,
      alt: true,
      shift: true,
      action: () => { triggered = true; },
      description: "Special Redo",
    });
    const handled = registry.dispatch({ key: "z", ctrlKey: true, altKey: true, shiftKey: true });
    assertEqual(handled, true);
    assertEqual(triggered, true);
  });

  it("TC-B13.5: Shortcuts registry handles re-registering the same key combination cleanly (overwrites)", () => {
    const registry = createShortcutRegistry();
    let first = false;
    let second = false;
    registry.register({ key: "h", ctrl: true, action: () => { first = true; }, description: "First" });
    registry.register({ key: "h", ctrl: true, action: () => { second = true; }, description: "Second" });

    registry.dispatch({ key: "h", ctrlKey: true });
    assertEqual(first, false);
    assertEqual(second, true, "Second registration overwrote first");
  });

  // Feature 14 Boundaries (5 tests)
  it("TC-B14.1: Tier engine handles Enterprise tier with Infinity quota bounds", () => {
    const ent = createTierQuotaEngine("Enterprise", { products: 999999 });
    const quota = ent.getProductQuota();
    assertEqual(quota.limit, Infinity);
    assertEqual(quota.percent, 0, "Infinity quota does not show finite percentage");
    assertEqual(ent.canAddProduct(), true);
    assertEqual(ent.getUpgradeTrigger(), false);
  });

  it("TC-B14.2: Tier engine handles zero products used (0% quota)", () => {
    const free = createTierQuotaEngine("Free", { products: 0 });
    assertEqual(free.getProductQuota().percent, 0);
    assertEqual(free.getProductQuota().state, "normal");
  });

  it("TC-B14.3: Tier engine handles usage exceeding 100% capacity (overflow scenario)", () => {
    const free = createTierQuotaEngine("Free", { products: 25 }); // 25 out of 20 = 125%
    assertEqual(free.getProductQuota().percent, 100, "Capped at 100% visual width");
    assertEqual(free.getProductQuota().state, "exceeded");
    assertEqual(free.canAddProduct(), false);
  });

  it("TC-B14.4: Tier engine handles unknown tier string by defaulting safely to Free tier", () => {
    const unknown = createTierQuotaEngine("UltraVipCustom", { products: 5 });
    assertEqual(unknown.getTier(), "UltraVipCustom");
    assertEqual(unknown.getProductQuota().limit, 20, "Fell back to Free limit of 20");
  });

  it("TC-B14.5: Tier engine exactly at 80% boundary triggers warning threshold", () => {
    const free = createTierQuotaEngine("Free", { products: 16 }); // 16 / 20 = exactly 80%
    assertEqual(free.getProductQuota().state, "warning");
    assertEqual(free.getUpgradeTrigger(), true);
  });

  // Feature 15 Boundaries (5 tests)
  it("TC-B15.1: Onboarding wizard handles empty steps array safely", () => {
    const wizard = createOnboardingWizardEngine([]);
    assertEqual(wizard.getCurrentStep(), undefined);
    assertEqual(wizard.getCurrentStepIndex(), 0);
  });

  it("TC-B15.2: Onboarding wizard handles prevStep at step 0 without negative index", () => {
    const wizard = createOnboardingWizardEngine([{ id: "s1" }]);
    const moved = wizard.prevStep();
    assertEqual(moved, false);
    assertEqual(wizard.getCurrentStepIndex(), 0);
  });

  it("TC-B15.3: Onboarding wizard single-step flow completes on nextStep", () => {
    const wizard = createOnboardingWizardEngine([{ id: "only_step", mandatory: true }]);
    assertEqual(wizard.isCompleted(), false);
    wizard.nextStep();
    assertEqual(wizard.isCompleted(), true);
  });

  it("TC-B15.4: Onboarding wizard skipping last step marks as incomplete if not advanced", () => {
    const wizard = createOnboardingWizardEngine([{ id: "s1", mandatory: false }]);
    const skipped = wizard.skipCurrentStep();
    assertEqual(skipped, false, "Cannot skip if no subsequent step exists");
  });

  it("TC-B15.5: Onboarding wizard draft accepts complex nested object updates without mutation", () => {
    const wizard = createOnboardingWizardEngine([{ id: "s1" }, { id: "s2" }]);
    const profile = { bank: { branch: "Thamel", pan: "123" } };
    wizard.updateDraft(profile);
    profile.bank.branch = "Pokhara"; // Mutate external
    assertEqual(wizard.getDraft().bank.branch, "Thamel", "Draft is protected from external mutation");
  });
});
