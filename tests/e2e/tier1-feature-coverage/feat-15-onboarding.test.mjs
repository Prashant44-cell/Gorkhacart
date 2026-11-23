import { describe, it, assert, assertEqual, assertDeepEqual } from "../harness/assertions.mjs";
import { createOnboardingWizardEngine } from "../harness/models.mjs";

const wizardSteps = [
  { id: "step_profile", title: "Business Profile", mandatory: true },
  { id: "step_payout", title: "Tax & Bank Info", mandatory: true },
  { id: "step_social", title: "Social Handles", mandatory: false },
  { id: "step_product", title: "First Product", mandatory: false },
];

describe("Tier 1 - Feature 15: Onboarding Data Capture Flow", () => {
  it("TC-15.1: Advances step-by-step and calculates progress completion percentage", () => {
    const wizard = createOnboardingWizardEngine(wizardSteps);
    assertEqual(wizard.getCurrentStepIndex(), 0);
    assertEqual(wizard.getProgressPercent(), 25); // 1 / 4 = 25%

    wizard.nextStep();
    assertEqual(wizard.getCurrentStepIndex(), 1);
    assertEqual(wizard.getProgressPercent(), 50); // 2 / 4 = 50%
  });

  it("TC-15.2: Updates and persists draft values across step navigation", () => {
    const wizard = createOnboardingWizardEngine(wizardSteps);
    wizard.updateDraft({ shopName: "Himalayan Forge", panNumber: "123456789" });
    wizard.nextStep();

    wizard.updateDraft({ bankName: "Nabil Bank", accountNo: "998877" });
    const draft = wizard.getDraft();

    assertEqual(draft.shopName, "Himalayan Forge");
    assertEqual(draft.bankName, "Nabil Bank");
  });

  it("TC-15.3: Supports backward navigation (prevStep) without losing entered draft data", () => {
    const wizard = createOnboardingWizardEngine(wizardSteps);
    wizard.updateDraft({ shopName: "Gorkha Teas" });
    wizard.nextStep();
    assertEqual(wizard.getCurrentStepIndex(), 1);

    wizard.prevStep();
    assertEqual(wizard.getCurrentStepIndex(), 0);
    assertEqual(wizard.getDraft().shopName, "Gorkha Teas", "Draft data intact on previous step");
  });

  it("TC-15.4: Allows skipping non-mandatory steps while guarding mandatory steps", () => {
    const wizard = createOnboardingWizardEngine(wizardSteps);
    // Step 0 is mandatory: skip should fail
    const skipStep0 = wizard.skipCurrentStep();
    assertEqual(skipStep0, false, "Cannot skip mandatory business profile");

    wizard.nextStep(); // To step 1 (mandatory)
    wizard.nextStep(); // To step 2 (optional social handles)
    assertEqual(wizard.getCurrentStep().id, "step_social");

    const skipStep2 = wizard.skipCurrentStep();
    assertEqual(skipStep2, true, "Optional social handles skipped successfully");
    assertEqual(wizard.getCurrentStep().id, "step_product");
  });

  it("TC-15.5: Final step completion marks wizard as complete", () => {
    const wizard = createOnboardingWizardEngine(wizardSteps);
    wizard.nextStep(); // step 1
    wizard.nextStep(); // step 2
    wizard.nextStep(); // step 3 (last step)
    assertEqual(wizard.isCompleted(), false);

    wizard.nextStep(); // Finish
    assertEqual(wizard.isCompleted(), true, "Onboarding marked complete");
  });
});
