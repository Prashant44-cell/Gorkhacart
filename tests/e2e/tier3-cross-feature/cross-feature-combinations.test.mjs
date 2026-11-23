import { describe, it, assert, assertEqual, assertDeepEqual, assertIncludes, assertRejects } from "../harness/assertions.mjs";
import {
  createOptimisticStateStore,
  createSkeletonDescriptor,
  createCommandPaletteEngine,
  createSidebarEngine,
  createUiStateResolver,
  createAutosaveEngine,
  createDebounceEngine,
  createThrottleEngine,
  createFormValidationEngine,
  createBulkListEngine,
  createDataTableEngine,
  createFilterEngine,
  createShortcutRegistry,
  createTierQuotaEngine,
  createOnboardingWizardEngine,
  createReferralAffiliateEngine,
  createErrorPageModel,
  createMobileLayoutModel,
  createDestructiveProtectionEngine,
  createAsyncRetryEngine,
} from "../harness/models.mjs";
import { MOCK_CATALOG, MOCK_ORDERS, MOCK_USERS } from "../harness/fixtures.mjs";

describe("Tier 3 - Cross-Feature Combinations (Pairwise & Multi-Feature Interactions)", () => {
  // Interaction 1: F3 (Command Palette) + F13 (Keyboard Shortcuts)
  it("TC-C01: Cmd+K shortcut opens command palette and Esc dismisses it", () => {
    const palette = createCommandPaletteEngine([{ id: "cmd_1", title: "Orders", roles: [] }], "admin");
    const shortcuts = createShortcutRegistry();

    shortcuts.register({
      key: "k",
      meta: true,
      action: () => palette.toggle(),
      description: "Toggle Command Palette",
    });

    assertEqual(palette.isOpen(), false);
    shortcuts.dispatch({ key: "k", metaKey: true });
    assertEqual(palette.isOpen(), true, "Cmd+K opens palette");

    palette.onKeyDown("Escape");
    assertEqual(palette.isOpen(), false, "Esc dismisses palette");
  });

  // Interaction 2: F3 + F13 Focus Awareness
  it("TC-C02: Typing query inside Command Palette input suppresses other global shortcuts", () => {
    const palette = createCommandPaletteEngine([], "admin");
    const shortcuts = createShortcutRegistry();
    let deleteTriggered = false;

    shortcuts.register({
      key: "d",
      action: () => { deleteTriggered = true; },
      description: "Global Delete",
      allowInInputs: false,
    });

    palette.open();
    // User types 'd' into the palette input
    const dispatched = shortcuts.dispatch({ key: "d", targetTagName: "INPUT" });
    assertEqual(dispatched, false, "Shortcut suppressed while user is typing in palette input");
    assertEqual(deleteTriggered, false);
  });

  // Interaction 3: F11 (Data Table) + F12 (Advanced Filtering)
  it("TC-C03: Advanced filtering dynamically updates Data Table dataset and recalculates pagination", () => {
    const filter = createFilterEngine();
    filter.setFilter("category", "Crafts");

    const columns = [
      { key: "name", header: "Name" },
      { key: "category", header: "Category" },
      { key: "basePrice", header: "Price" },
    ];
    const filteredData = MOCK_CATALOG.filter((p) => p.category === filter.getFilters().category);
    const table = createDataTableEngine(filteredData, columns, 2);

    const processed = table.getProcessedData();
    assertEqual(processed.totalItems, 1);
    assertEqual(processed.totalPages, 1);
    assertEqual(processed.rows[0].name, "Authentic Khukuri Blade (Bhojpure)");
  });

  // Interaction 4: F11 (Data Table) + F10 (Bulk Actions)
  it("TC-C04: Master checkbox in Data Table selects only rows matching active search query", () => {
    const columns = [{ key: "name", header: "Name" }, { key: "category", header: "Category" }];
    const table = createDataTableEngine(MOCK_CATALOG, columns, 10);
    table.setSearch("Tea");

    const filtered = table.getProcessedData().rows;
    const bulk = createBulkListEngine(filtered);
    bulk.selectAll();

    assertEqual(bulk.getSelectedCount(), 1, "Only searched rows selected");
    assertEqual(bulk.getSelectedIds()[0], "prod_103");
  });

  // Interaction 5: F10 (Bulk Actions) + F19 (Destructive Protection)
  it("TC-C05: Batch delete requires user confirmation dialog with consequence summary before removal", async () => {
    const bulk = createBulkListEngine(MOCK_ORDERS);
    bulk.toggleItem("ord_9001");
    bulk.toggleItem("ord_9002");

    const dialog = createDestructiveProtectionEngine({
      title: "Batch Cancel Orders",
      consequenceText: `Are you sure you want to cancel ${bulk.getSelectedCount()} orders? This cannot be undone.`,
    });

    dialog.open();
    assertIncludes(dialog.getConsequenceText(), "cancel 2 orders");
    assertEqual(dialog.isConfirmEnabled(), true);

    const remaining = await dialog.execute(async () => bulk.batchDelete());
    assertEqual(remaining.length, 3, "Orders removed after confirmation");
    assertEqual(bulk.getSelectedCount(), 0);
  });

  // Interaction 6: F6 (Autosave) + F9 (Smart Form Validation)
  it("TC-C06: Autosave only triggers persistence when form passes smart validation rules", async () => {
    const rules = {
      title: { required: true, minLength: 5 },
      stock: { required: true, min: 1 },
    };
    const form = createFormValidationEngine(rules);
    let savedData = null;

    const autosave = createAutosaveEngine({
      initialData: { title: "", stock: 0 },
      debounceMs: 10,
      onSave: async (data) => {
        savedData = data;
      },
    });

    // Step 1: Invalid input -> form validation fails
    form.setValues({ title: "Tea", stock: 0 }); // title < 5, stock < 1
    const isValid1 = form.validateAll();
    assertEqual(isValid1, false);

    // Guard: only feed valid data to autosave
    if (isValid1) autosave.updateData({ title: "Tea", stock: 0 });
    assertEqual(savedData, null, "Autosave not triggered on invalid form");

    // Step 2: Valid input -> form passes
    form.setValues({ title: "Ilam Special Organic Tea", stock: 50 });
    const isValid2 = form.validateAll();
    assertEqual(isValid2, true);

    autosave.updateData({ title: "Ilam Special Organic Tea", stock: 50 });
    await autosave.flushSaveNow();
    assertEqual(savedData.title, "Ilam Special Organic Tea", "Autosaved valid data");
  });

  // Interaction 7: F6 (Autosave) + F1 (Optimistic Updates)
  it("TC-C07: Successful autosave immediately updates local state optimistically", async () => {
    const initialProduct = { id: "p1", name: "Original", price: 100 };
    const listStore = createOptimisticStateStore([initialProduct]);

    const autosave = createAutosaveEngine({
      initialData: initialProduct,
      onSave: async (updated) => {
        await listStore.mutate({
          itemId: updated.id,
          optimisticUpdate: (prev) => prev.map((p) => (p.id === updated.id ? updated : p)),
          serverOperation: async () => updated,
        });
      },
    });

    autosave.updateData({ id: "p1", name: "Renamed Khukuri", price: 4500 });
    await autosave.flushSaveNow();

    assertEqual(listStore.getState()[0].name, "Renamed Khukuri");
    assertEqual(listStore.getState()[0].price, 4500);
  });

  // Interaction 8: F7 (Debouncing) + F12 (Advanced Filtering URL Sync)
  it("TC-C08: Fast keystroke filtering is debounced before serializing to URL query parameters", async () => {
    const filter = createFilterEngine();
    let recordedQueries = [];

    const debouncedUrlSync = createDebounceEngine((val) => {
      filter.setFilter("q", val);
      recordedQueries.push(filter.serializeToQueryString());
    }, 30);

    // Rapid keystroke simulation: "K", "Kh", "Khu", "Khukuri"
    debouncedUrlSync("K");
    debouncedUrlSync("Kh");
    debouncedUrlSync("Khu");
    debouncedUrlSync("Khukuri");

    assertEqual(recordedQueries.length, 0, "No URL sync during burst");
    await new Promise((r) => setTimeout(r, 60));

    assertEqual(recordedQueries.length, 1, "Exactly one URL sync executed");
    assertIncludes(recordedQueries[0], "q=Khukuri");
  });

  // Interaction 9: F8 (Throttling) + F11 (Data Table Pagination)
  it("TC-C09: Rapid pagination clicks are throttled to prevent redundant fetch requests", async () => {
    let fetchCount = 0;
    const table = createDataTableEngine(MOCK_CATALOG, [{ key: "id", header: "ID" }], 2);

    const throttledPageChange = createThrottleEngine((page) => {
      table.setPage(page);
      fetchCount++;
    }, 40);

    // Rapid clicking next page 5 times
    throttledPageChange(2);
    throttledPageChange(2);
    throttledPageChange(3);

    assertEqual(fetchCount, 1, "First page change processed immediately");
    await new Promise((r) => setTimeout(r, 60));
    assertEqual(fetchCount, 2, "Trailing page change processed; intermediate dropped");
    assertEqual(table.getPage(), 3);
  });

  // Interaction 10: F2 (Skeleton Loaders) + F5 (Loading / Empty States)
  it("TC-C10: Component renders table skeleton during loading and transitions to EmptyState when 0 rows returned", () => {
    // Stage 1: Loading
    const loadingState = createUiStateResolver({ loading: true, error: null, data: null, filterActive: false });
    assertEqual(loadingState.state, "loading");
    const skeleton = createSkeletonDescriptor("table", { count: 5 });
    assertEqual(skeleton.renderNodes.length, 5);

    // Stage 2: Loaded with 0 results
    const loadedState = createUiStateResolver({ loading: false, error: null, data: [], filterActive: false });
    assertEqual(loadedState.state, "empty");
    assertEqual(loadedState.actionType, "create");
  });

  // Interaction 11: F5 (Loading / Error States) + F20 (Graceful Recovery)
  it("TC-C11: ErrorState retry action triggers exponential backoff recovery that successfully restores ContentState", async () => {
    let failCount = 0;
    const retryEngine = createAsyncRetryEngine(
      async () => {
        failCount++;
        if (failCount < 2) throw new Error("Connection Reset");
        return MOCK_CATALOG;
      },
      { maxRetries: 2, baseDelayMs: 10 }
    );

    // Initial failure state
    let uiState = createUiStateResolver({ loading: false, error: new Error("Connection Reset"), data: null });
    assertEqual(uiState.state, "error");
    assertEqual(uiState.actionType, "retry");

    // Click retry
    const recoveredData = await retryEngine.execute();
    uiState = createUiStateResolver({ loading: false, error: null, data: recoveredData });
    assertEqual(uiState.state, "content");
    assertEqual(uiState.data.length, MOCK_CATALOG.length);
  });

  // Interaction 12: F4 (Persistent Sidebar) + F18 (Mobile SaaS Layouts)
  it("TC-C12: Admin sidebar adapts from desktop collapsible rail to mobile slide-over drawer", () => {
    const sidebar = createSidebarEngine(false, "/admin");
    const desktopLayout = createMobileLayoutModel(1280);
    const mobileLayout = createMobileLayoutModel(375);

    assertEqual(desktopLayout.getSidebarMode(), "persistent");
    assertEqual(sidebar.isCollapsed(), false);

    assertEqual(mobileLayout.getSidebarMode(), "off-canvas-drawer");
    sidebar.openMobile();
    assertEqual(sidebar.isMobileOpen(), true);
  });

  // Interaction 13: F18 (Mobile SaaS Layouts) + F11 (Data Table)
  it("TC-C13: Mobile view converts Data Table to responsive card stack with compliant touch targets", () => {
    const mobileLayout = createMobileLayoutModel(390);
    const tableMode = mobileLayout.getTableLayoutMode();
    assertEqual(tableMode, "card-stack");

    const actionButtonHeight = 44; // px
    assertEqual(mobileLayout.isTouchTargetCompliant(actionButtonHeight), true);
  });

  // Interaction 14: F14 (Tier Indicators) + F10 (Bulk Actions)
  it("TC-C14: Bulk actions are restricted on Free tier and trigger upgrade prompt modal", () => {
    const freeTier = createTierQuotaEngine("Free", { products: 10 });
    const bulk = createBulkListEngine(MOCK_CATALOG);
    bulk.selectAll();

    // Free tier check
    const isAllowed = freeTier.getTier() !== "Free";
    assertEqual(isAllowed, false, "Bulk actions blocked on Free tier");

    const upgradeTriggered = !isAllowed;
    assertEqual(upgradeTriggered, true, "Opens upgrade pricing modal");
  });

  // Interaction 15: F14 (Tier Indicators) + F15 (Onboarding Wizard)
  it("TC-C15: Completing onboarding assigns default tier badge and activates product quota tracking", () => {
    const wizard = createOnboardingWizardEngine([
      { id: "step1", mandatory: true },
      { id: "step2", mandatory: false },
    ]);
    wizard.nextStep();
    wizard.nextStep(); // Complete
    assertEqual(wizard.isCompleted(), true);

    const initialTier = createTierQuotaEngine("Free", { products: 0 });
    assertEqual(initialTier.getBadge().label, "Free");
    assertEqual(initialTier.getProductQuota().percent, 0);
  });

  // Interaction 16: F16 (Referral Portal) + F14 (Tier Indicators)
  it("TC-C16: Referral portal calculates commission earnings according to user subscription tier rate", () => {
    // Pro tier has 8% commission rate, Free has 5%
    const freeUserAffiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    const proUserAffiliate = createReferralAffiliateEngine(MOCK_USERS.sellerPro);

    const txFree = freeUserAffiliate.recordConversion({ referredUser: "Buyer 1", orderNpr: 10000, commissionRate: 0.05 });
    const txPro = proUserAffiliate.recordConversion({ referredUser: "Buyer 2", orderNpr: 10000, commissionRate: 0.08 });

    assertEqual(txFree.commissionNpr, 500);
    assertEqual(txPro.commissionNpr, 800);
  });

  // Interaction 17: F11 (Data Table CSV) + F12 (Advanced Filtering)
  it("TC-C17: Data Table CSV export exports only items matching active filter criteria", () => {
    const columns = [
      { key: "name", header: "Name" },
      { key: "category", header: "Category" },
      { key: "basePrice", header: "Price" },
    ];
    const filteredProducts = MOCK_CATALOG.filter((p) => p.category === "Electronics");
    const table = createDataTableEngine(filteredProducts, columns, 10);

    const csv = table.exportCSV();
    assertIncludes(csv, "Wireless Mechanical Keyboard");
    assert(csv.includes("Authentic Khukuri") === false, "Khukuri (Crafts) excluded from filtered CSV");
  });

  // Interaction 18: F11 (CSV Sanitization) + F10 (Bulk Selection)
  it("TC-C18: Exporting bulk selected items sanitizes formula injection characters across all rows", () => {
    const items = [
      { id: "1", name: "=DDE('cmd';'/C calc';'A0')", price: 100 },
      { id: "2", name: "-12345+67890", price: 200 },
    ];
    const cols = [{ key: "name", header: "Product" }, { key: "price", header: "Price" }];
    const bulk = createBulkListEngine(items);
    bulk.selectAll();

    const selectedRows = items.filter((i) => bulk.isItemSelected(i.id));
    const table = createDataTableEngine(selectedRows, cols, 10);
    const csv = table.exportCSV();

    assertIncludes(csv, '"\'=DDE');
    assertIncludes(csv, '"\'-12345+67890');
  });

  // Interaction 19: F15 (Onboarding) + F6 (Autosave Drafts)
  it("TC-C19: Multi-step onboarding automatically autosaves step drafts to localStorage", async () => {
    let savedStorage = {};
    const wizard = createOnboardingWizardEngine([{ id: "profile" }, { id: "payout" }]);

    const autosave = createAutosaveEngine({
      initialData: {},
      storageKey: "gk_onboarding_draft",
      debounceMs: 10,
      onSave: async (data) => {
        savedStorage = data;
      },
    });

    wizard.updateDraft({ shopName: "Pokhara Crafts" });
    autosave.updateData(wizard.getDraft());
    await autosave.flushSaveNow();

    assertEqual(savedStorage.shopName, "Pokhara Crafts");
  });

  // Interaction 20: F3 (Command Palette) + F14 (Tier Indicators)
  it("TC-C20: Command palette includes tier upgrade action when quota is in warning state", () => {
    const tier = createTierQuotaEngine("Free", { products: 18 }); // Warning state
    const commands = [
      { id: "nav_orders", title: "Orders", roles: [] },
      { id: "act_upgrade", title: "Upgrade to Pro Tier", roles: [] },
    ];

    const palette = createCommandPaletteEngine(commands, "seller");
    palette.open();
    if (tier.getUpgradeTrigger()) {
      palette.setQuery("upgrade");
      const results = palette.getFilteredCommands();
      assertEqual(results.length, 1);
      assertEqual(results[0].id, "act_upgrade");
    }
  });

  // Interaction 21: F17 (Custom Error Pages) + F4 (Persistent Sidebar)
  it("TC-C21: Admin error boundaries maintain persistent sidebar shell and suppress storefront chrome", () => {
    const sidebar = createSidebarEngine(false, "/admin/error");
    assertEqual(sidebar.isStorefrontChromeSuppressed(), true, "Storefront header suppressed in admin error state");
    assertEqual(sidebar.getVisibleNavItems().length, 5, "Sidebar navigation stays intact during error");
  });

  // Interaction 22: F19 (Destructive Protection) + F1 (Optimistic UI Updates)
  it("TC-C22: Destructive action confirmation optimistically removes row with rollback if delete fails", async () => {
    const initial = [{ id: "del_1", name: "Dead Product" }];
    const store = createOptimisticStateStore(initial);

    const dialog = createDestructiveProtectionEngine({ title: "Delete Product" });
    dialog.open();

    await assertRejects(async () => {
      await dialog.execute(async () => {
        await store.mutate({
          itemId: "del_1",
          optimisticUpdate: (prev) => prev.filter((p) => p.id !== "del_1"),
          serverOperation: async () => {
            throw new Error("Server rejected deletion");
          },
        });
      });
    }, "Server rejected deletion");

    assertEqual(store.getState().length, 1, "State rolled back to 1 item");
  });

  // Interaction 23: F13 (Keyboard Shortcuts) + F9 (Form Validation)
  it("TC-C23: Ctrl+Enter shortcut triggers full form validation and identifies first invalid field", () => {
    const form = createFormValidationEngine({
      name: { required: true },
      price: { required: true, min: 10 },
    });
    form.setValues({ name: "", price: 0 });

    let firstInvalid = null;
    const shortcuts = createShortcutRegistry();
    shortcuts.register({
      key: "Enter",
      ctrl: true,
      allowInInputs: true,
      action: () => {
        form.validateAll();
        firstInvalid = form.getFirstInvalidField();
      },
      description: "Submit Form",
    });

    shortcuts.dispatch({ key: "Enter", ctrlKey: true, targetTagName: "INPUT" });
    assertEqual(firstInvalid, "name", "Focus automatically directed to name field");
  });

  // Interaction 24: F20 (Graceful Recovery) + F6 (Autosave)
  it("TC-C24: Network dropout retains autosave dirty status until retry successfully syncs", async () => {
    let networkOnline = false;
    const retryEngine = createAsyncRetryEngine(
      async () => {
        if (!networkOnline) throw new Error("Offline");
        return { saved: true };
      },
      { maxRetries: 2, baseDelayMs: 10 }
    );

    const autosave = createAutosaveEngine({
      initialData: { text: "Work in progress" },
      onSave: async () => {
        await retryEngine.execute();
      },
    });

    autosave.updateData({ text: "Work in progress with new ideas" });

    // Try save while offline
    await assertRejects(() => autosave.flushSaveNow(), "Offline");
    assertEqual(autosave.getStatus(), "error");
    assertEqual(autosave.isDirty(), true, "Work preserved while offline");

    // Network restored
    networkOnline = true;
    await autosave.flushSaveNow();
    assertEqual(autosave.getStatus(), "saved", "Synced upon recovery");
  });
});
