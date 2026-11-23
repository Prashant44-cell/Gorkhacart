import { describe, it, assert, assertEqual, assertMatch, assertIncludes } from "../harness/assertions.mjs";
import { createReferralAffiliateEngine } from "../harness/models.mjs";
import { MOCK_USERS } from "../harness/fixtures.mjs";

describe("Tier 1 - Feature 16: Referral and Affiliate Pages", () => {
  it("TC-16.1: Generates unique branded referral code and valid share URL", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    const code = affiliate.getReferralCode();
    assertMatch(code, /^GK-[A-Z0-9]+-\d{4}$/, "Must follow GK-{USER_SUFFIX}-{RANDOM} format");

    const shareUrl = affiliate.getShareUrl();
    assertIncludes(shareUrl, `/signup?ref=${code}`);
  });

  it("TC-16.2: Records referral link clicks/visits and updates stats", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    assertEqual(affiliate.getStats().visits, 0);

    affiliate.recordVisit();
    affiliate.recordVisit();
    assertEqual(affiliate.getStats().visits, 2);
  });

  it("TC-16.3: Records conversions and calculates commission in NPR based on rate", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    affiliate.recordVisit();
    affiliate.recordVisit();

    const tx = affiliate.recordConversion({
      referredUser: "Aayush K.",
      orderNpr: 10000,
      commissionRate: 0.05, // 5%
    });

    assertEqual(tx.commissionNpr, 500, "5% of 10,000 NPR is 500 NPR");
    assertEqual(tx.status, "Pending");

    const stats = affiliate.getStats();
    assertEqual(stats.conversions, 1);
    assertEqual(stats.conversionRate, 50.0); // 1 conv / 2 visits = 50%
    assertEqual(stats.totalEarningsNpr, 500);
  });

  it("TC-16.4: Maintains chronological commission earnings ledger with status tracking", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    affiliate.recordConversion({ referredUser: "User 1", orderNpr: 4000, commissionRate: 0.05 });
    affiliate.recordConversion({ referredUser: "User 2", orderNpr: 8000, commissionRate: 0.05 });

    const ledger = affiliate.getLedger();
    assertEqual(ledger.length, 2);
    assertEqual(ledger[0].referredUser, "User 2", "Newest conversion at index 0");
    assertEqual(ledger[1].referredUser, "User 1");
  });

  it("TC-16.5: Transitions commission payout status from Pending to Paid", () => {
    const affiliate = createReferralAffiliateEngine(MOCK_USERS.customer);
    const tx = affiliate.recordConversion({ referredUser: "User 1", orderNpr: 2000, commissionRate: 0.1 });
    assertEqual(tx.status, "Pending");

    affiliate.markPayoutPaid(tx.id);
    const updated = affiliate.getLedger().find((e) => e.id === tx.id);
    assertEqual(updated.status, "Paid", "Status transitioned to Paid");
  });
});
