import { describe, it, assert, assertEqual } from "../harness/assertions.mjs";
import { createShortcutRegistry } from "../harness/models.mjs";

describe("Tier 1 - Feature 13: Global Keyboard Shortcuts", () => {
  it("TC-13.1: Registers and triggers shortcut callback on matching key combination", () => {
    const registry = createShortcutRegistry();
    let triggered = false;

    registry.register({
      key: "k",
      ctrl: true,
      action: () => { triggered = true; },
      description: "Open Command Palette",
    });

    const handled = registry.dispatch({ key: "k", ctrlKey: true });
    assertEqual(handled, true);
    assertEqual(triggered, true);
  });

  it("TC-13.2: Suppresses shortcut when user is actively typing in an input field", () => {
    const registry = createShortcutRegistry();
    let triggered = false;

    registry.register({
      key: "s",
      ctrl: true,
      allowInInputs: false,
      action: () => { triggered = true; },
      description: "Quick Save",
    });

    // Simulated event originating from an input
    const handled = registry.dispatch({ key: "s", ctrlKey: true, targetTagName: "INPUT" });
    assertEqual(handled, false, "Shortcut suppressed inside INPUT");
    assertEqual(triggered, false);
  });

  it("TC-13.3: Permits specific shortcuts (allowInInputs=true) inside input fields", () => {
    const registry = createShortcutRegistry();
    let escapeTriggered = false;

    registry.register({
      key: "Escape",
      allowInInputs: true,
      action: () => { escapeTriggered = true; },
      description: "Dismiss modal or blur",
    });

    const handled = registry.dispatch({ key: "Escape", targetTagName: "TEXTAREA" });
    assertEqual(handled, true);
    assertEqual(escapeTriggered, true, "Escape permitted in inputs");
  });

  it("TC-13.4: Unregisters shortcut cleanly via returned cleanup function", () => {
    const registry = createShortcutRegistry();
    let count = 0;

    const unregister = registry.register({
      key: "p",
      alt: true,
      action: () => { count++; },
      description: "Profile toggle",
    });

    registry.dispatch({ key: "p", altKey: true });
    assertEqual(count, 1);

    unregister(); // Remove
    const handledAgain = registry.dispatch({ key: "p", altKey: true });
    assertEqual(handledAgain, false);
    assertEqual(count, 1, "Count should not increase after unregister");
  });

  it("TC-13.5: Provides listing of all registered shortcuts for help modal", () => {
    const registry = createShortcutRegistry();
    registry.register({ key: "k", meta: true, description: "Command Palette", action: () => {} });
    registry.register({ key: "/", description: "Focus Search", action: () => {} });

    const all = registry.getAllShortcuts();
    assertEqual(all.length, 2);
    assertEqual(all[0].description, "Command Palette");
    assertEqual(all[1].description, "Focus Search");
  });
});
