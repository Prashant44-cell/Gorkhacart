#!/usr/bin/env node

/**
 * GorkhaKart Master E2E Test Runner
 * Executes all 4 tiers across 20 SaaS features (236 total test cases).
 */

import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registry, runRegisteredSuites } from "./harness/assertions.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Tier 1 Test Files (20 features * 5 tests = 100 tests)
const TIER_1_FILES = [
  "tier1-feature-coverage/feat-01-optimistic.test.mjs",
  "tier1-feature-coverage/feat-02-skeletons.test.mjs",
  "tier1-feature-coverage/feat-03-command-palette.test.mjs",
  "tier1-feature-coverage/feat-04-sidebar-nav.test.mjs",
  "tier1-feature-coverage/feat-05-states.test.mjs",
  "tier1-feature-coverage/feat-06-autosave.test.mjs",
  "tier1-feature-coverage/feat-07-debouncing.test.mjs",
  "tier1-feature-coverage/feat-08-throttling.test.mjs",
  "tier1-feature-coverage/feat-09-form-validation.test.mjs",
  "tier1-feature-coverage/feat-10-bulk-actions.test.mjs",
  "tier1-feature-coverage/feat-11-data-table.test.mjs",
  "tier1-feature-coverage/feat-12-filtering.test.mjs",
  "tier1-feature-coverage/feat-13-keyboard-shortcuts.test.mjs",
  "tier1-feature-coverage/feat-14-tier-indicators.test.mjs",
  "tier1-feature-coverage/feat-15-onboarding.test.mjs",
  "tier1-feature-coverage/feat-16-referrals.test.mjs",
  "tier1-feature-coverage/feat-17-error-pages.test.mjs",
  "tier1-feature-coverage/feat-18-mobile-layout.test.mjs",
  "tier1-feature-coverage/feat-19-destructive-actions.test.mjs",
  "tier1-feature-coverage/feat-20-graceful-recovery.test.mjs",
];

// Tier 2 Test Files (4 suites * 25 tests = 100 tests)
const TIER_2_FILES = [
  "tier2-boundary-corners/feat-01-to-05-boundaries.test.mjs",
  "tier2-boundary-corners/feat-06-to-10-boundaries.test.mjs",
  "tier2-boundary-corners/feat-11-to-15-boundaries.test.mjs",
  "tier2-boundary-corners/feat-16-to-20-boundaries.test.mjs",
];

// Tier 3 Test Files (24 cross-feature tests)
const TIER_3_FILES = [
  "tier3-cross-feature/cross-feature-combinations.test.mjs",
];

// Tier 4 Test Files (12 real-world SaaS scenarios)
const TIER_4_FILES = [
  "tier4-real-world-scenarios/saas-application-scenarios.test.mjs",
];

async function main() {
  const args = process.argv.slice(2);
  const tierArg = args.find((a) => a.startsWith("--tier="));
  const requestedTier = tierArg ? tierArg.split("=")[1] : "all";

  let filesToRun = [];
  if (requestedTier === "1") filesToRun = TIER_1_FILES;
  else if (requestedTier === "2") filesToRun = TIER_2_FILES;
  else if (requestedTier === "3") filesToRun = TIER_3_FILES;
  else if (requestedTier === "4") filesToRun = TIER_4_FILES;
  else filesToRun = [...TIER_1_FILES, ...TIER_2_FILES, ...TIER_3_FILES, ...TIER_4_FILES];

  console.log("================================================================================");
  console.log("        GORKHAKART PRODUCTION SAAS UPGRADE — MASTER E2E TEST RUNNER             ");
  console.log("================================================================================");
  console.log(`Execution Mode: Tier ${requestedTier.toUpperCase()}`);
  console.log(`Suites to load: ${filesToRun.length}`);
  console.log("--------------------------------------------------------------------------------");

  registry.clear();

  // Load all test files
  for (const relPath of filesToRun) {
    const fullPath = path.resolve(__dirname, relPath);
    const fileUrl = pathToFileURL(fullPath).href;
    await import(fileUrl);
  }

  // Execute registered suites
  const summary = await runRegisteredSuites({ verbose: true });

  console.log("\n============================= EXECUTION RESULTS ===============================");
  for (const suite of summary.results) {
    const icon = suite.failed === 0 ? "✓" : "✗";
    console.log(`${icon} ${suite.name} (${suite.passed}/${suite.tests.length} passed, ${suite.durationMs}ms)`);
    if (suite.failed > 0) {
      for (const t of suite.tests) {
        if (!t.passed) {
          console.error(`    FAILED: ${t.description}`);
          console.error(`    ${t.error?.message || t.error}`);
        }
      }
    }
  }

  console.log("================================================================================");
  console.log("                       4-TIER SCORECARD & SUMMARY                               ");
  console.log("================================================================================");
  console.log(`Total Test Suites   : ${summary.totalSuites}`);
  console.log(`Total Test Cases    : ${summary.totalTests} (Target: >=230)`);
  console.log(`Passed Test Cases   : ${summary.passedCount}`);
  console.log(`Failed Test Cases   : ${summary.failedCount}`);
  console.log(`Total Duration      : ${(summary.totalDurationMs / 1000).toFixed(2)}s`);
  console.log("--------------------------------------------------------------------------------");

  if (summary.failedCount === 0) {
    console.log(`🏆 STATUS: ALL ${summary.totalTests} E2E TESTS PASSED WITH 100% SUCCESS RATE!`);
    console.log("================================================================================\n");
    process.exit(0);
  } else {
    console.error(`💥 STATUS: ${summary.failedCount} TESTS FAILED!`);
    console.log("================================================================================\n");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("FATAL RUNNER ERROR:", err);
  process.exit(1);
});
