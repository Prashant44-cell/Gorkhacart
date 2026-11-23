import { describe, it, assert, assertEqual, assertIncludes } from "../harness/assertions.mjs";
import { createErrorPageModel } from "../harness/models.mjs";

describe("Tier 1 - Feature 17: Custom 404 / Error Pages", () => {
  it("TC-17.1: Not-found page descriptor provides Go Back and Return Home actions", () => {
    const errorModel = createErrorPageModel();
    const notFound = errorModel.notFoundDescriptor;

    assertEqual(notFound.title, "404 - Page Not Found");
    assertIncludes(notFound.actions, "goBack", "Must include client history back button");
    assertIncludes(notFound.actions, "goHome", "Must include return home button");
  });

  it("TC-17.2: Not-found page provides live catalog search input for stranded buyers", () => {
    const errorModel = createErrorPageModel();
    assertEqual(errorModel.notFoundDescriptor.hasSearchInput, true);
  });

  it("TC-17.3: App error boundary page exposes reset ('Try Again') trigger", () => {
    const errorModel = createErrorPageModel();
    const appErr = errorModel.appErrorDescriptor;

    assertEqual(appErr.hasTryAgain, true, "Must provide reset / try again function");
    assertEqual(appErr.hasReturnHome, true);
  });

  it("TC-17.4: App error boundary surfaces error digest for developer triage", () => {
    const errorModel = createErrorPageModel();
    assertEqual(errorModel.appErrorDescriptor.exposesDigest, true, "Next.js digest string surfaced");
  });

  it("TC-17.5: Root global error boundary renders full HTML root fallback and reload", () => {
    const errorModel = createErrorPageModel();
    const globalErr = errorModel.globalErrorDescriptor;

    assertEqual(globalErr.rendersHtmlRoot, true, "global-error.tsx must render <html> and <body>");
    assertEqual(globalErr.hasReload, true, "Reload trigger available for catastrophic root failure");
  });
});
