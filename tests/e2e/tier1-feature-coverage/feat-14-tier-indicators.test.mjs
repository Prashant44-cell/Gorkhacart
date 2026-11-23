import { describe, it, assert, assertEqual, assertIncludes } from "../harness/assertions.mjs";
import { createTierQuotaEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 14: Subscription/Tier-Based UI Indicators", () => {
  it("TC-14.1: Renders distinct TierBadge styling and labels for Free, Pro, Business, Enterprise", () => {
    const freeEngine = createTierQuotaEngine("Free");
    const proEngine = createTierQuotaEngine("Pro");
    const entEngine = createTierQuotaEngine("Enterprise");

    assertEqual(freeEngine.getBadge().label, "Free");
    assertEqual(proEngine.getBadge().label, "Pro");
    assertEqual(entEngine.getBadge().label, "Enterprise");
    assertIncludes(proEngine.getBadge().className, "bg-blue-100");
  });

  it("TC-14.2: Calculates quota progress bar usage percentage accurately", () => {
    const engine = createTierQuotaEngine("Free", { products: 15 }); // 15 out of 20 = 75%
    const quota = engine.getProductQuota();
    assertEqual(quota.used, 15);
    assertEqual(quota.limit, 20);
    assertEqual(quota.percent, 75);
    assertEqual(quota.state, "normal");
  });

  it("TC-14.3: Transitions quota state to warning at >=80% and exceeded at 100%", () => {
    const warnEngine = createTierQuotaEngine("Free", { products: 17 }); // 17/20 = 85%
    assertEqual(warnEngine.getProductQuota().state, "warning");

    const maxEngine = createTierQuotaEngine("Free", { products: 20 }); // 20/20 = 100%
    assertEqual(maxEngine.getProductQuota().state, "exceeded");
  });

  it("TC-14.4: Prevents adding new products when quota limit is reached", () => {
    const freeEngine = createTierQuotaEngine("Free", { products: 20 });
    assertEqual(freeEngine.canAddProduct(), false, "Cannot add product when at limit");

    const proEngine = createTierQuotaEngine("Pro", { products: 20 }); // Pro limit is 200
    assertEqual(proEngine.canAddProduct(), true, "Can add product under Pro limit");
  });

  it("TC-14.5: Activates upgrade trigger modal when quota state is warning or exceeded", () => {
    const normalEngine = createTierQuotaEngine("Free", { products: 10 });
    assertEqual(normalEngine.getUpgradeTrigger(), false, "No upgrade prompt in normal state");

    const warnEngine = createTierQuotaEngine("Free", { products: 18 });
    assertEqual(warnEngine.getUpgradeTrigger(), true, "Upgrade trigger active in warning state");
  });
});
