import { describe, it, assert, assertEqual, assertRejects } from "../harness/assertions.mjs";
import { createDestructiveProtectionEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 19: Destructive Action Protection", () => {
  it("TC-19.1: Standard confirmation displays consequence explanation and toggle state", () => {
    const dialog = createDestructiveProtectionEngine({
      title: "Cancel Order",
      consequenceText: "This will release allocated inventory and notify the customer.",
    });

    assertEqual(dialog.isOpen(), false);
    dialog.open();
    assertEqual(dialog.isOpen(), true);
    assertEqual(dialog.getConsequenceText(), "This will release allocated inventory and notify the customer.");
    assertEqual(dialog.isConfirmEnabled(), true, "Standard dialog confirm is enabled immediately");
  });

  it("TC-19.2: High-severity destructive action requires exact typed phrase confirmation", () => {
    const dialog = createDestructiveProtectionEngine({
      title: "Delete Storefront",
      consequenceText: "This action is permanent and cannot be undone.",
      requiredConfirmationPhrase: "DELETE-STORE",
    });

    dialog.open();
    assertEqual(dialog.isConfirmEnabled(), false, "Confirm disabled initially");

    dialog.setInputPhrase("delete-store"); // lowercase mismatch
    assertEqual(dialog.isConfirmEnabled(), false, "Case sensitive match required");

    dialog.setInputPhrase("DELETE-STORE");
    assertEqual(dialog.isConfirmEnabled(), true, "Confirm enabled upon exact match");
  });

  it("TC-19.3: Rejects execution if confirmation phrase does not match requirement", async () => {
    const dialog = createDestructiveProtectionEngine({
      title: "Purge Database",
      requiredConfirmationPhrase: "CONFIRM_PURGE",
    });

    dialog.open();
    dialog.setInputPhrase("WRONG");

    await assertRejects(async () => {
      await dialog.execute(async () => ({ purged: true }));
    }, "Confirmation phrase mismatch");
  });

  it("TC-19.4: Manages in-flight execution state and prevents duplicate triggers", async () => {
    const dialog = createDestructiveProtectionEngine({ title: "Delete Product" });
    dialog.open();

    let finished = false;
    const execPromise = dialog.execute(async () => {
      await new Promise((r) => setTimeout(r, 20));
      finished = true;
      return { deleted: true };
    });

    assertEqual(dialog.isExecuting(), true, "isExecuting flag active during async call");
    assertEqual(dialog.isConfirmEnabled(), false, "Confirm button disabled while executing");

    await execPromise;
    assertEqual(finished, true);
    assertEqual(dialog.isExecuting(), false);
    assertEqual(dialog.isOpen(), false, "Dialog closes on successful execution");
  });

  it("TC-19.5: Close action resets input phrase and dismisses dialog", () => {
    const dialog = createDestructiveProtectionEngine({
      title: "Drop Table",
      requiredConfirmationPhrase: "DROP",
    });

    dialog.open();
    dialog.setInputPhrase("DR");
    dialog.close();

    assertEqual(dialog.isOpen(), false);

    dialog.open();
    assertEqual(dialog.isConfirmEnabled(), false, "Input phrase was reset on close");
  });
});
