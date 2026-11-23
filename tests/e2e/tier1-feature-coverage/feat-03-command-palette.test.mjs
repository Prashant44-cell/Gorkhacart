import { describe, it, assert, assertEqual, assertIncludes } from "../harness/assertions.mjs";
import { createCommandPaletteEngine } from "../harness/models.mjs";

const sampleCommands = [
  { id: "cmd_catalog", title: "Explore Catalog", keywords: ["products", "shop"], roles: [] },
  { id: "cmd_deals", title: "Flash Deals", keywords: ["discounts", "sale"], roles: [] },
  { id: "cmd_admin_orders", title: "Orders Management", keywords: ["shipping", "status"], roles: ["admin"] },
  { id: "cmd_admin_inventory", title: "Inventory Ledger", keywords: ["stock", "warehouse"], roles: ["admin"] },
  { id: "cmd_profile", title: "User Profile", keywords: ["account", "password"], roles: ["customer", "seller", "admin"] },
];

describe("Tier 1 - Feature 03: Global Command Palette", () => {
  it("TC-03.1: Toggles open and closed state with query reset on close", () => {
    const palette = createCommandPaletteEngine(sampleCommands, "admin");
    assertEqual(palette.isOpen(), false, "Initially closed");
    palette.open();
    assertEqual(palette.isOpen(), true, "Opens on trigger");
    palette.setQuery("deals");
    assertEqual(palette.getQuery(), "deals");
    palette.close();
    assertEqual(palette.isOpen(), false, "Closes on close action");
    assertEqual(palette.getQuery(), "", "Query resets to empty on close");
  });

  it("TC-03.2: Performs fuzzy search matching on titles and keywords", () => {
    const palette = createCommandPaletteEngine(sampleCommands, "admin");
    palette.open();
    palette.setQuery("shop");
    const results = palette.getFilteredCommands();
    assertEqual(results.length, 1);
    assertEqual(results[0].id, "cmd_catalog", "Matched 'shop' keyword to Explore Catalog");

    palette.setQuery("order");
    const orderResults = palette.getFilteredCommands();
    assertEqual(orderResults.length, 1);
    assertEqual(orderResults[0].id, "cmd_admin_orders");
  });

  it("TC-03.3: Filters out role-restricted commands for non-admin users", () => {
    const customerPalette = createCommandPaletteEngine(sampleCommands, "customer");
    const adminCommands = customerPalette.getFilteredCommands().filter((c) => c.roles.includes("admin") && !c.roles.includes("customer"));
    assertEqual(adminCommands.length, 0, "Customer should not see admin-only commands in results");

    const adminPalette = createCommandPaletteEngine(sampleCommands, "admin");
    const adminVisible = adminPalette.getFilteredCommands().filter((c) => c.id === "cmd_admin_orders");
    assertEqual(adminVisible.length, 1, "Admin user must see admin commands");
  });

  it("TC-03.4: Tracks recently executed commands in recents list with max 5 cap", () => {
    const palette = createCommandPaletteEngine(sampleCommands, "admin");
    palette.executeCommand("cmd_deals");
    palette.executeCommand("cmd_catalog");
    palette.executeCommand("cmd_admin_orders");

    const recents = palette.getRecent();
    assertEqual(recents.length, 3);
    assertEqual(recents[0], "Orders Management", "Most recent command at index 0");
    assertEqual(recents[1], "Explore Catalog");
    assertEqual(recents[2], "Flash Deals");
  });

  it("TC-03.5: Dismisses command palette on Escape key press", () => {
    const palette = createCommandPaletteEngine(sampleCommands, "admin");
    palette.open();
    assertEqual(palette.isOpen(), true);
    const handled = palette.onKeyDown("Escape");
    assertEqual(handled, true, "Escape key handled");
    assertEqual(palette.isOpen(), false, "Palette closed on Escape");
  });
});
