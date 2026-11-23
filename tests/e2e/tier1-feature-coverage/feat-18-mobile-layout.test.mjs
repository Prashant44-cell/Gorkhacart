import { describe, it, assert, assertEqual } from "../harness/assertions.mjs";
import { createMobileLayoutModel } from "../harness/models.mjs";

describe("Tier 1 - Feature 18: Mobile-Optimized SaaS Layouts", () => {
  it("TC-18.1: Converts data tables to card-stack widgets on mobile viewports (<768px)", () => {
    const mobileModel = createMobileLayoutModel(375); // iPhone viewport
    assertEqual(mobileModel.isMobile, true);
    assertEqual(mobileModel.getTableLayoutMode(), "card-stack", "Tables transform to card stack on mobile");

    const desktopModel = createMobileLayoutModel(1280);
    assertEqual(desktopModel.isMobile, false);
    assertEqual(desktopModel.getTableLayoutMode(), "tabular", "Desktop maintains tabular layout");
  });

  it("TC-18.2: Validates WCAG / Apple HIG >= 44x44px minimum interactive touch targets", () => {
    const mobileModel = createMobileLayoutModel(390);
    assertEqual(mobileModel.isTouchTargetCompliant(44), true, "44px target compliant");
    assertEqual(mobileModel.isTouchTargetCompliant(48), true, "48px target compliant");
    assertEqual(mobileModel.isTouchTargetCompliant(32), false, "32px target fails compliance");
    assertEqual(mobileModel.isTouchTargetCompliant(22), false, "22px table button fails compliance");
  });

  it("TC-18.3: Transforms centered desktop modals to bottom-sheet drawers on mobile", () => {
    const mobile = createMobileLayoutModel(414);
    assertEqual(mobile.getDialogMode(), "bottom-sheet");

    const desktop = createMobileLayoutModel(1440);
    assertEqual(desktop.getDialogMode(), "centered-modal");
  });

  it("TC-18.4: Switches sidebar navigation from persistent rail to off-canvas drawer on mobile", () => {
    const mobile = createMobileLayoutModel(600);
    assertEqual(mobile.getSidebarMode(), "off-canvas-drawer");

    const desktop = createMobileLayoutModel(1200);
    assertEqual(desktop.getSidebarMode(), "persistent");
  });

  it("TC-18.5: Evaluates tablet viewport (768px - 1023px) intermediate breakpoint state", () => {
    const tablet = createMobileLayoutModel(820); // iPad
    assertEqual(tablet.isTablet, true);
    assertEqual(tablet.isMobile, false);
    assertEqual(tablet.getTableLayoutMode(), "tabular", "Tablet maintains tabular mode");
    assertEqual(tablet.getSidebarMode(), "off-canvas-drawer", "Tablet uses drawer to conserve horizontal real estate");
  });
});
