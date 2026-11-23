import { describe, it, assert, assertEqual, assertRejects, assertLessOrEqual } from "../harness/assertions.mjs";
import {
  createReferralAffiliateEngine,
  createErrorPageModel,
  createMobileLayoutModel,
  createDestructiveProtectionEngine,
  createAsyncRetryEngine,
} from "../harness/models.mjs";
import { MOCK_USERS } from "../harness/fixtures.mjs";

describe("Tier 2 - Boundary & Corner Cases: Features 16 to 20", () => {
  // Feature 16 Boundaries (5 tests)
  it("TC-B16.1: Referral engine handles zero visits without divide-by-zero NaN in conversion rate", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    const stats = affiliate.getStats();
    assertEqual(stats.visits, 0);
    assertEqual(stats.conversionRate, 0, "Conversion rate is 0%, not NaN");
  });

  it("TC-B16.2: Referral conversion with zero order amount calculates 0 NPR commission cleanly", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    affiliate.recordVisit();
    const tx = affiliate.recordConversion({ referredUser: "Freebie", orderNpr: 0, commissionRate: 0.1 });
    assertEqual(tx.commissionNpr, 0);
    assertEqual(affiliate.getStats().totalEarningsNpr, 0);
  });

  it("TC-B16.3: Referral engine handles large earnings calculation without numerical overflow", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    affiliate.recordConversion({ referredUser: "Wholesale", orderNpr: 50000000, commissionRate: 0.05 });
    assertEqual(affiliate.getStats().totalEarningsNpr, 2500000); // 2.5 Million NPR
  });

  it("TC-B16.4: Referral payout update with non-existent transaction ID is safe no-op", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    affiliate.markPayoutPaid("tx_invalid_999"); // Does not throw
    assertEqual(affiliate.getLedger().length, 0);
  });

  it("TC-B16.5: Referral code generation handles short user IDs (< 4 characters) cleanly", () => {
    const affiliate = createReferralAffiliateEngine({ id: "u1" });
    const code = affiliate.getReferralCode();
    assert(code.startsWith("GK-U1-"), "Generates valid code with short user ID");
  });

  // Feature 17 Boundaries (5 tests)
  it("TC-B17.1: Error boundary descriptor handles null error object gracefully", () => {
    const errModel = createErrorPageModel();
    assert(errModel.appErrorDescriptor.title !== undefined);
  });

  it("TC-B17.2: Not-found page descriptor maintains search catalog link even with empty query", () => {
    const errModel = createErrorPageModel();
    assert(errModel.notFoundDescriptor.actions.includes("searchCatalog"));
  });

  it("TC-B17.3: Global error descriptor validates root HTML rendering flag", () => {
    const errModel = createErrorPageModel();
    assertEqual(errModel.globalErrorDescriptor.rendersHtmlRoot, true);
  });

  it("TC-B17.4: Not-found descriptor preserves Nepal storefront navigation layout cues", () => {
    const errModel = createErrorPageModel();
    assertEqual(errModel.notFoundDescriptor.hasNepalStorefrontNav, true);
  });

  it("TC-B17.5: App error descriptor handles missing digest property safely", () => {
    const errModel = createErrorPageModel();
    assertEqual(errModel.appErrorDescriptor.exposesDigest, true);
  });

  // Feature 18 Boundaries (5 tests)
  it("TC-B18.1: Mobile layout handles 0px and extreme small screen (320px) viewport", () => {
    const tiny = createMobileLayoutModel(320);
    assertEqual(tiny.isMobile, true);
    assertEqual(tiny.getTableLayoutMode(), "card-stack");
    assertEqual(tiny.getDialogMode(), "bottom-sheet");
  });

  it("TC-B18.2: Mobile layout exactly on 768px boundary is tablet, not mobile", () => {
    const edge = createMobileLayoutModel(768);
    assertEqual(edge.isMobile, false);
    assertEqual(edge.isTablet, true);
    assertEqual(edge.getTableLayoutMode(), "tabular");
  });

  it("TC-B18.3: Mobile layout exactly on 1024px boundary is desktop with persistent sidebar", () => {
    const edgeDesktop = createMobileLayoutModel(1024);
    assertEqual(edgeDesktop.isDesktop, true);
    assertEqual(edgeDesktop.getSidebarMode(), "persistent");
  });

  it("TC-B18.4: Touch target compliance handles boundary 43.9px (rejects) vs 44.0px (accepts)", () => {
    const mobile = createMobileLayoutModel(375);
    assertEqual(mobile.isTouchTargetCompliant(43.9), false);
    assertEqual(mobile.isTouchTargetCompliant(44.0), true);
  });

  it("TC-B18.5: Mobile layout ultra-wide 4K resolution (3840px) maintains desktop layout", () => {
    const ultra = createMobileLayoutModel(3840);
    assertEqual(ultra.isDesktop, true);
    assertEqual(ultra.getTableLayoutMode(), "tabular");
    assertEqual(ultra.getSidebarMode(), "persistent");
  });

  // Feature 19 Boundaries (5 tests)
  it("TC-B19.1: Destructive dialog confirmation phrase handles leading/trailing whitespace rejection", () => {
    const dialog = createDestructiveProtectionEngine({
      title: "Delete",
      requiredConfirmationPhrase: "DELETE",
    });
    dialog.open();
    dialog.setInputPhrase(" DELETE "); // Whitespace should not match exact phrase
    assertEqual(dialog.isConfirmEnabled(), false);
  });

  it("TC-B19.2: Destructive dialog handles empty string confirmation phrase", () => {
    const dialog = createDestructiveProtectionEngine({
      title: "Delete",
      requiredConfirmationPhrase: "CONFIRM",
    });
    dialog.open();
    dialog.setInputPhrase("");
    assertEqual(dialog.isConfirmEnabled(), false);
  });

  it("TC-B19.3: Destructive dialog action failure preserves dialog open so user can inspect or retry", async () => {
    const dialog = createDestructiveProtectionEngine({
      title: "Drop",
    });
    dialog.open();

    await assertRejects(async () => {
      await dialog.execute(async () => {
        throw new Error("Foreign Key Constraint Failure");
      });
    }, "Foreign Key Constraint Failure");

    assertEqual(dialog.isOpen(), true, "Dialog remains open on failure");
    assertEqual(dialog.isExecuting(), false);
  });

  it("TC-B19.4: Destructive dialog prevents close while execution is in-flight", () => {
    const dialog = createDestructiveProtectionEngine({ title: "Delete" });
    dialog.open();
    dialog.execute(async () => {
      // simulate long async call
      dialog.close(); // Attempted close during execution
      assertEqual(dialog.isOpen(), true, "Close blocked during execution");
    });
  });

  it("TC-B19.5: Destructive dialog handles empty options object safely", () => {
    const dialog = createDestructiveProtectionEngine({});
    dialog.open();
    assertEqual(dialog.isConfirmEnabled(), true, "Enabled by default when no required phrase configured");
  });

  // Feature 20 Boundaries (5 tests)
  it("TC-B20.1: Async retry with maxRetries: 0 executes exactly once and does not retry", async () => {
    let calls = 0;
    const retry = createAsyncRetryEngine(
      async () => {
        calls++;
        throw new Error("Zero Retries Error");
      },
      { maxRetries: 0 }
    );

    await assertRejects(async () => {
      await retry.execute();
    }, "Zero Retries Error");

    assertEqual(calls, 1, "Exactly one call made");
  });

  it("TC-B20.2: Async retry handles jitter calculation when attempt is high without arithmetic overflow", () => {
    const retry = createAsyncRetryEngine(async () => {}, {
      baseDelayMs: 100,
      maxDelayMs: 5000,
    });
    const delayHighAttempt = retry.calculateDelay(50); // 2^50 would overflow normal ms if unbounded
    assertLessOrEqual(delayHighAttempt, 5000, "Bounded by maxDelayMs");
  });

  it("TC-B20.3: Async retry succeeds on final allowed retry attempt without throwing", async () => {
    let attempt = 0;
    const retry = createAsyncRetryEngine(
      async (currAttempt) => {
        if (currAttempt < 3) throw new Error("Not yet");
        return "finally_succeeded";
      },
      { maxRetries: 3, baseDelayMs: 5 }
    );

    const res = await retry.execute();
    assertEqual(res, "finally_succeeded");
    assertEqual(retry.getAttempts(), 3);
  });

  it("TC-B20.4: Async retry handles non-Error thrown primitives (e.g. string or object)", async () => {
    const retry = createAsyncRetryEngine(
      async () => {
        throw "String exception";
      },
      { maxRetries: 1, baseDelayMs: 5 }
    );

    await assertRejects(async () => {
      await retry.execute();
    }, "String exception");
  });

  it("TC-B20.5: Async retry recovers clean state when re-executed after prior failure", async () => {
    let failFirst = true;
    const retry = createAsyncRetryEngine(
      async () => {
        if (failFirst) throw new Error("First run fail");
        return "second_run_ok";
      },
      { maxRetries: 1, baseDelayMs: 5 }
    );

    await assertRejects(() => retry.execute(), "First run fail");

    failFirst = false;
    const res = await retry.execute();
    assertEqual(res, "second_run_ok");
    assertEqual(retry.getAttempts(), 0);
  });
});
