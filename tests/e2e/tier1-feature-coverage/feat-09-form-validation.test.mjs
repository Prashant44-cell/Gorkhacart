import { describe, it, assert, assertEqual, assertDeepEqual } from "../harness/assertions.mjs";
import { createFormValidationEngine } from "../harness/models.mjs";

const productRules = {
  name: { required: true, minLength: 3, requiredMessage: "Product title is required" },
  basePrice: { required: true, min: 10, requiredMessage: "Price is required" },
  sku: { required: true, pattern: /^GK-[A-Z0-9-]+$/, patternMessage: "SKU format must match GK-XXXX" },
  category: { required: true, requiredMessage: "Category is required" },
};

describe("Tier 1 - Feature 09: Smart Form Validation", () => {
  it("TC-09.1: Validates required fields and reports field-specific inline error messages", () => {
    const form = createFormValidationEngine(productRules);
    form.setValues({ name: "", basePrice: 0 });
    form.touchField("name");

    const errors = form.getErrors();
    assertEqual(errors.name, "Product title is required");
    assertEqual(errors.basePrice, undefined, "Untouched field basePrice has no inline error yet");
  });

  it("TC-09.2: Touched state prevents showing validation errors until field is interacted with", () => {
    const form = createFormValidationEngine(productRules);
    form.setValues({ name: "A" }); // Invalid: < 3 chars

    assertEqual(form.isFieldTouched("name"), false);
    assertEqual(Object.keys(form.getErrors()).length, 0, "No errors displayed for untouched fields");

    form.touchField("name");
    assertEqual(form.isFieldTouched("name"), true);
    assertEqual(form.getErrors().name, "name must be at least 3 characters");
  });

  it("TC-09.3: Identifies first invalid field in DOM/schema order for automated focus", () => {
    const form = createFormValidationEngine(productRules);
    form.setValues({ name: "Valid Name", basePrice: 5, sku: "invalid-sku" }); // basePrice < 10, sku bad
    form.validateAll();

    const firstInvalid = form.getFirstInvalidField();
    assertEqual(firstInvalid, "basePrice", "First invalid field should be basePrice");
  });

  it("TC-09.4: Pattern validation enforces regex constraints with custom messages", () => {
    const form = createFormValidationEngine(productRules);
    form.setValues({ sku: "INVALID_SKU_WITHOUT_PREFIX" });
    form.touchField("sku");

    assertEqual(form.getErrors().sku, "SKU format must match GK-XXXX");

    form.setValues({ sku: "GK-PROD-999" });
    form.touchField("sku");
    assertEqual(form.getErrors().sku, undefined, "Error cleared when valid SKU supplied");
  });

  it("TC-09.5: validateAll marks all fields touched and confirms valid status on full form pass", () => {
    const form = createFormValidationEngine(productRules);
    form.setValues({
      name: "Authentic Khukuri",
      basePrice: 4500,
      sku: "GK-BHOJ-001",
      category: "Crafts",
    });

    const isAllValid = form.validateAll();
    assertEqual(isAllValid, true, "Entire form passes validation");
    assertEqual(form.isValid(), true);
    assertEqual(form.getFirstInvalidField(), null);
    assertEqual(Object.keys(form.getErrors()).length, 0);
  });
});
