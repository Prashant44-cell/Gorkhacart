import { describe, it, assert, assertEqual, assertIncludes } from "../harness/assertions.mjs";
import { createSidebarEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 04: Persistent Sidebar Navigation", () => {
  it("TC-04.1: Toggles collapse state between expanded and collapsed", () => {
    const sidebar = createSidebarEngine(false, "/admin");
    assertEqual(sidebar.isCollapsed(), false, "Default expanded");
    const newState = sidebar.toggleCollapse();
    assertEqual(newState, true);
    assertEqual(sidebar.isCollapsed(), true, "Now collapsed");
    sidebar.toggleCollapse();
    assertEqual(sidebar.isCollapsed(), false, "Now expanded again");
  });

  it("TC-04.2: Exposes hover tooltips with navigation labels when collapsed", () => {
    const sidebar = createSidebarEngine(true, "/admin");
    const tooltip = sidebar.getTooltipFor("Orders");
    assertEqual(tooltip, "Orders", "Tooltip rendered in collapsed mode");

    sidebar.toggleCollapse(); // Expand
    const expandedTooltip = sidebar.getTooltipFor("Orders");
    assertEqual(expandedTooltip, null, "Tooltip suppressed in expanded mode as labels are visible inline");
  });

  it("TC-04.3: Tracks active path and highlights active navigation item", () => {
    const sidebar = createSidebarEngine(false, "/admin/products");
    assertEqual(sidebar.getActivePath(), "/admin/products");
    sidebar.setPath("/admin/delivery-partners");
    assertEqual(sidebar.getActivePath(), "/admin/delivery-partners");
  });

  it("TC-04.4: Suppresses buyer storefront header/footer chrome on admin routes", () => {
    const sidebar = createSidebarEngine();
    assertEqual(sidebar.isStorefrontChromeSuppressed("/admin"), true, "Suppressed on /admin");
    assertEqual(sidebar.isStorefrontChromeSuppressed("/admin/products"), true, "Suppressed on /admin/products");
    assertEqual(sidebar.isStorefrontChromeSuppressed("/catalog"), false, "Visible on /catalog");
    assertEqual(sidebar.isStorefrontChromeSuppressed("/deals"), false, "Visible on /deals");
  });

  it("TC-04.5: Mobile drawer opens, closes, and auto-dismisses on path change", () => {
    const sidebar = createSidebarEngine(false, "/admin");
    assertEqual(sidebar.isMobileOpen(), false);
    sidebar.openMobile();
    assertEqual(sidebar.isMobileOpen(), true, "Mobile drawer opened");
    sidebar.setPath("/admin?tab=orders");
    assertEqual(sidebar.isMobileOpen(), false, "Drawer automatically closes when user navigates to a new route");
  });
});
