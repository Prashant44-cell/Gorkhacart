import { describe, it, assert, assertEqual, assertDeepEqual, assertIncludes } from "../harness/assertions.mjs";
import { createFilterEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 12: Advanced Data Filtering", () => {
  it("TC-12.1: Sets and gets multi-select category filters and status filters", () => {
    const filter = createFilterEngine();
    filter.setFilter("categories", ["Crafts", "Groceries"]);
    filter.setFilter("status", "published");

    const current = filter.getFilters();
    assertDeepEqual(current.categories, ["Crafts", "Groceries"]);
    assertEqual(current.status, "published");
  });

  it("TC-12.2: Generates active filter chips with individual removal keys", () => {
    const filter = createFilterEngine({ status: "delivered", province: "Bagmati" });
    const chips = filter.getFilterChips();

    assertEqual(chips.length, 2);
    assertEqual(chips[0].key, "status");
    assertEqual(chips[0].value, "delivered");

    filter.removeFilter("status");
    assertEqual(filter.getFilterChips().length, 1);
    assertEqual(filter.getFilterChips()[0].key, "province");
  });

  it("TC-12.3: clearAll wipes all active filter states", () => {
    const filter = createFilterEngine({ status: "pending", minPrice: 1000, tag: "made-in-nepal" });
    assertEqual(filter.getFilterChips().length, 3);

    filter.clearAll();
    assertEqual(filter.getFilterChips().length, 0);
    assertDeepEqual(filter.getFilters(), {});
  });

  it("TC-12.4: Serializes active filters into URL query string parameters", () => {
    const filter = createFilterEngine();
    filter.setFilter("status", "dispatched");
    filter.setFilter("provinces", ["Bagmati", "Gandaki"]);
    filter.setFilter("price", { min: 500, max: 5000 });

    const qs = filter.serializeToQueryString();
    assertIncludes(qs, "status=dispatched");
    assertIncludes(qs, "provinces=Bagmati%2CGandaki");
    assertIncludes(qs, "price_min=500");
    assertIncludes(qs, "price_max=5000");
  });

  it("TC-12.5: Deserializes URL query string parameters back into filter state", () => {
    const filter = createFilterEngine();
    const qs = "status=pending&provinces=Koshi%2CLumbini&price_min=1000&price_max=8000";
    const deserialized = filter.deserializeFromQueryString(qs);

    assertEqual(deserialized.status, "pending");
    assertDeepEqual(deserialized.provinces, ["Koshi", "Lumbini"]);
    assertEqual(deserialized.price.min, 1000);
    assertEqual(deserialized.price.max, 8000);
  });
});
