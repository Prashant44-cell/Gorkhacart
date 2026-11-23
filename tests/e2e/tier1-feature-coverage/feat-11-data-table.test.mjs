import { describe, it, assert, assertEqual, assertIncludes } from "../harness/assertions.mjs";
import { createDataTableEngine } from "../harness/models.mjs";
import { MOCK_CATALOG } from "../harness/fixtures.mjs";

const columns = [
  { key: "name", header: "Product Name" },
  { key: "category", header: "Category" },
  { key: "basePrice", header: "Price (NPR)" },
  { key: "totalStock", header: "Stock" },
];

describe("Tier 1 - Feature 11: Reusable Data Table", () => {
  it("TC-11.1: Handles sorting in ascending and descending directions", () => {
    const table = createDataTableEngine(MOCK_CATALOG, columns, 10);
    table.setSort("basePrice");
    let processed = table.getProcessedData();
    assertEqual(processed.rows[0].basePrice, 950, "Ascending sort lowest price first (Ilam Tea)");

    table.setSort("basePrice"); // Toggle to desc
    processed = table.getProcessedData();
    assertEqual(processed.rows[0].basePrice, 7500, "Descending sort highest price first (Keyboard)");
  });

  it("TC-11.2: Paginates data into slices based on configured page size", () => {
    const table = createDataTableEngine(MOCK_CATALOG, columns, 2);
    let page1 = table.getProcessedData();
    assertEqual(page1.rows.length, 2, "Page 1 has 2 items");
    assertEqual(page1.totalPages, 3, "6 items / 2 pageSize = 3 pages");
    assertEqual(page1.currentPage, 1);

    table.setPage(2);
    let page2 = table.getProcessedData();
    assertEqual(page2.rows.length, 2);
    assertEqual(page2.currentPage, 2);
    assertEqual(page2.rows[0].id, "prod_103");
  });

  it("TC-11.3: Toggles column visibility dynamically", () => {
    const table = createDataTableEngine(MOCK_CATALOG, columns, 10);
    assertEqual(table.getVisibleColumns().length, 4);

    table.toggleColumnVisibility("totalStock");
    assertEqual(table.getVisibleColumns().length, 3, "Stock column hidden");
    assertEqual(table.getVisibleColumns().some((c) => c.key === "totalStock"), false);

    table.toggleColumnVisibility("totalStock");
    assertEqual(table.getVisibleColumns().length, 4, "Stock column restored");
  });

  it("TC-11.4: Filters data dynamically with multi-field search query", () => {
    const table = createDataTableEngine(MOCK_CATALOG, columns, 10);
    table.setSearch("Tea");
    const processed = table.getProcessedData();
    assertEqual(processed.totalItems, 1);
    assertEqual(processed.rows[0].name, "Ilam Orthodox Black Tea (Special Reserve)");
  });

  it("TC-11.5: Generates RFC 4180 CSV export with CWE-1236 formula injection sanitization", () => {
    const adversarialData = [
      { name: "=cmd|' /C calc'!A0", category: "Exploit", basePrice: 100, totalStock: 5 },
      { name: "+SUM(A1:A10)", category: "Exploit", basePrice: 200, totalStock: 10 },
      { name: "Normal Khukuri", category: "Crafts", basePrice: 4500, totalStock: 35 },
    ];
    const table = createDataTableEngine(adversarialData, columns, 10);
    const csv = table.exportCSV();

    assertIncludes(csv, '"\'=cmd|\' /C calc\'!A0"', "Formula starting with '=' must be prepended with single quote");
    assertIncludes(csv, '"\'+SUM(A1:A10)"', "Formula starting with '+' must be prepended with single quote");
    assertIncludes(csv, '"Normal Khukuri"', "Normal text must not be prepended");
  });
});
