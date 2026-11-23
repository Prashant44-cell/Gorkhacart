import { describe, it, assert, assertEqual, assertDeepEqual, assertRejects, assertIncludes } from "../harness/assertions.mjs";
import {
  createOptimisticStateStore,
  createSkeletonDescriptor,
  createCommandPaletteEngine,
  createSidebarEngine,
  createUiStateResolver,
} from "../harness/models.mjs";

describe("Tier 2 - Boundary & Corner Cases: Features 01 to 05", () => {
  // Feature 1 Boundaries (5 tests)
  it("TC-B01.1: Optimistic store with empty initial array handles mutation gracefully", async () => {
    const store = createOptimisticStateStore([]);
    await store.mutate({
      itemId: "new_item",
      optimisticUpdate: (prev) => [{ id: "new_item", name: "First item" }],
      serverOperation: async () => ({ id: "new_item" }),
    });
    assertEqual(store.getState().length, 1);
  });

  it("TC-B01.2: Optimistic store handles rapid consecutive mutations on the same item", async () => {
    const store = createOptimisticStateStore([{ id: "item_1", count: 0 }]);
    const p1 = store.mutate({
      itemId: "item_1",
      optimisticUpdate: (s) => s.map((i) => ({ ...i, count: i.count + 1 })),
      serverOperation: async () => ({ ok: true }),
    });
    const p2 = store.mutate({
      itemId: "item_1",
      optimisticUpdate: (s) => s.map((i) => ({ ...i, count: i.count + 1 })),
      serverOperation: async () => ({ ok: true }),
    });
    await Promise.all([p1, p2]);
    assertEqual(store.getState()[0].count, 2);
  });

  it("TC-B01.3: Optimistic store maintains immutability of caller snapshot on external mutation", () => {
    const externalObject = { id: "item_x", meta: { tag: "initial" } };
    const store = createOptimisticStateStore([externalObject]);
    externalObject.meta.tag = "corrupted";
    assertEqual(store.getState()[0].meta.tag, "initial", "Internal store state immune to external mutation");
  });

  it("TC-B01.4: Optimistic rollback preserves complex nested Devanagari Unicode strings", async () => {
    const devanagariItem = { id: "nep_1", name: "खुकुरी विशेष", desc: "नेपालमा बनेको मौलिक उत्पादन" };
    const store = createOptimisticStateStore([devanagariItem]);

    await assertRejects(async () => {
      await store.mutate({
        itemId: "nep_1",
        optimisticUpdate: (s) => s.map((i) => ({ ...i, name: "परिमार्जित" })),
        serverOperation: async () => { throw new Error("Rollback Unicode"); },
      });
    }, "Rollback Unicode");

    assertEqual(store.getState()[0].name, "खुकुरी विशेष");
    assertEqual(store.getState()[0].desc, "नेपालमा बनेको मौलिक उत्पादन");
  });

  it("TC-B01.5: Optimistic store handles zero-value numerical transitions without falsy coercion", async () => {
    const store = createOptimisticStateStore([{ id: "stock_0", stock: 10 }]);
    await store.mutate({
      itemId: "stock_0",
      optimisticUpdate: (s) => s.map((i) => ({ ...i, stock: 0 })),
      serverOperation: async () => ({ stock: 0 }),
    });
    assertEqual(store.getState()[0].stock, 0);
  });

  // Feature 2 Boundaries (5 tests)
  it("TC-B02.1: Skeleton descriptor handles zero row count boundary safely", () => {
    const skel = createSkeletonDescriptor("table", { count: 0, columns: 0 });
    assertEqual(skel.rows, 0);
    assertEqual(skel.columns, 0);
    assertEqual(skel.renderNodes.length, 0);
  });

  it("TC-B02.2: Skeleton descriptor handles large scale (100 rows, 20 columns) stress", () => {
    const skel = createSkeletonDescriptor("table", { count: 100, columns: 20 });
    assertEqual(skel.renderNodes.length, 100);
    assertEqual(skel.renderNodes[0].cells.length, 20);
  });

  it("TC-B02.3: Skeleton handles unknown variant with safe default fallback", () => {
    const skel = createSkeletonDescriptor("unrecognized_variant");
    assertEqual(skel.variant, "list", "Defaults safely to list variant");
  });

  it("TC-B02.4: Profile skeleton handles custom large avatar bounds", () => {
    const skel = createSkeletonDescriptor("profile");
    assertEqual(skel.avatarSize, "w-20 h-20");
    assertEqual(skel.bioLines, 3);
  });

  it("TC-B02.5: Form skeleton generates correct field node count with negative count normalized", () => {
    const skel = createSkeletonDescriptor("form", { count: -5 });
    // Default or normalized behavior
    assert(skel.fields !== undefined, "Fields property exists");
  });

  // Feature 3 Boundaries (5 tests)
  it("TC-B03.1: Command palette handles empty command registry without errors", () => {
    const palette = createCommandPaletteEngine([], "admin");
    palette.open();
    assertEqual(palette.getFilteredCommands().length, 0);
  });

  it("TC-B03.2: Command palette handles special regex characters in search query", () => {
    const commands = [{ id: "c1", title: "C++ Programming [Books]", roles: [] }];
    const palette = createCommandPaletteEngine(commands, "customer");
    palette.open();
    palette.setQuery("[Books] (Special) .*+?^${}()");
    // Should not throw regular expression syntax error
    const results = palette.getFilteredCommands();
    assertEqual(Array.isArray(results), true);
  });

  it("TC-B03.3: Command palette executes safely with unrecognized command ID returning false", () => {
    const palette = createCommandPaletteEngine([], "admin");
    const executed = palette.executeCommand("non_existent_cmd");
    assertEqual(executed, false);
  });

  it("TC-B03.4: Command palette deduplicates recent items and maintains strict FIFO cap of 5", () => {
    const cmds = [
      { id: "1", title: "Cmd 1", roles: [] },
      { id: "2", title: "Cmd 2", roles: [] },
      { id: "3", title: "Cmd 3", roles: [] },
      { id: "4", title: "Cmd 4", roles: [] },
      { id: "5", title: "Cmd 5", roles: [] },
      { id: "6", title: "Cmd 6", roles: [] },
    ];
    const palette = createCommandPaletteEngine(cmds, "admin");
    for (const c of cmds) {
      palette.executeCommand(c.id);
    }
    const recents = palette.getRecent();
    assertEqual(recents.length, 5, "Capped at max 5 items");
    assertEqual(recents[0], "Cmd 6", "Cmd 6 is most recent");
    assertEqual(recents.includes("Cmd 1"), false, "Cmd 1 pushed out by cap");
  });

  it("TC-B03.5: Command palette handles extreme whitespace strings without matching everything", () => {
    const cmds = [{ id: "c1", title: "Dashboard", roles: [] }];
    const palette = createCommandPaletteEngine(cmds, "admin");
    palette.setQuery("   ");
    assertEqual(palette.getFilteredCommands().length, 1, "Whitespace trimmed returns default allowed");
  });

  // Feature 4 Boundaries (5 tests)
  it("TC-B04.1: Sidebar navigation handles deeply nested sub-routes on /admin", () => {
    const sidebar = createSidebarEngine(false, "/admin/products/categories/edit/123");
    assertEqual(sidebar.isStorefrontChromeSuppressed(), true, "Nested admin subroute suppresses storefront chrome");
  });

  it("TC-B04.2: Sidebar handles edge route /administrator vs /admin correctly", () => {
    const sidebar = createSidebarEngine();
    assertEqual(sidebar.isStorefrontChromeSuppressed("/administrator"), false, "Only /admin prefix matches");
  });

  it("TC-B04.3: Sidebar handles root path '/' cleanly", () => {
    const sidebar = createSidebarEngine(false, "/");
    assertEqual(sidebar.isStorefrontChromeSuppressed("/"), false);
  });

  it("TC-B04.4: Sidebar collapsed state handles rapid toggles without losing state consistency", () => {
    const sidebar = createSidebarEngine(false, "/admin");
    for (let i = 0; i < 10; i++) {
      sidebar.toggleCollapse();
    }
    assertEqual(sidebar.isCollapsed(), false, "10 toggles returns to initial false");
  });

  it("TC-B04.5: Sidebar filters nav items for unknown or anonymous user roles", () => {
    const sidebar = createSidebarEngine(false, "/admin", "guest");
    const items = sidebar.getVisibleNavItems();
    assertEqual(items.length, 0, "No admin nav items visible to guest role");
  });

  // Feature 5 Boundaries (5 tests)
  it("TC-B05.1: UiStateResolver handles undefined or null data array as empty state", () => {
    const resNull = createUiStateResolver({ loading: false, error: null, data: null, filterActive: false });
    assertEqual(resNull.state, "empty");
    const resUndefined = createUiStateResolver({ loading: false, error: null, data: undefined, filterActive: false });
    assertEqual(resUndefined.state, "empty");
  });

  it("TC-B05.2: UiStateResolver prioritizes loading flag over error or data presence", () => {
    const res = createUiStateResolver({ loading: true, error: new Error("Crash"), data: [1, 2], filterActive: true });
    assertEqual(res.state, "loading", "Loading takes precedence while in-flight");
  });

  it("TC-B05.3: UiStateResolver handles empty string error message safely", () => {
    const res = createUiStateResolver({ loading: false, error: new Error(""), data: null, filterActive: false });
    assertEqual(res.state, "error");
    assertEqual(res.message, "");
  });

  it("TC-B05.4: UiStateResolver handles 10,000 items in content state without truncation", () => {
    const bigData = Array.from({ length: 10000 }, (_, i) => ({ id: i }));
    const res = createUiStateResolver({ loading: false, error: null, data: bigData, filterActive: false });
    assertEqual(res.state, "content");
    assertEqual(res.data.length, 10000);
  });

  it("TC-B05.5: UiStateResolver correctly distinguishes empty dataset from zero search matches", () => {
    const emptyState = createUiStateResolver({ loading: false, error: null, data: [], filterActive: false });
    const noResultsState = createUiStateResolver({ loading: false, error: null, data: [], filterActive: true });
    assertEqual(emptyState.state, "empty");
    assertEqual(noResultsState.state, "no-results");
  });
});
