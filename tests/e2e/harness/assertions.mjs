/**
 * GorkhaKart E2E Test Assertion & Suite Framework
 * Opaque-box testing utilities with clear diagnostics and timing.
 */

export class AssertionError extends Error {
  constructor(message, actual, expected) {
    super(message);
    this.name = "AssertionError";
    this.actual = actual;
    this.expected = expected;
  }
}

export function assert(condition, message) {
  if (!condition) {
    throw new AssertionError(message || "Assertion failed: condition is false", false, true);
  }
}

export function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new AssertionError(
      `${message || "Expected equality"} -> Actual: ${JSON.stringify(actual)} | Expected: ${JSON.stringify(expected)}`,
      actual,
      expected
    );
  }
}

export function assertNotEqual(actual, expected, message) {
  if (actual === expected) {
    throw new AssertionError(
      `${message || "Expected values to differ"} -> Value: ${JSON.stringify(actual)}`,
      actual,
      expected
    );
  }
}

export function assertDeepEqual(actual, expected, message) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new AssertionError(
      `${message || "Expected deep equality"} -> Actual: ${actualStr} | Expected: ${expectedStr}`,
      actual,
      expected
    );
  }
}

export function assertMatch(string, regex, message) {
  if (!regex.test(string)) {
    throw new AssertionError(
      `${message || "String does not match pattern"} -> String: "${string}" | Pattern: ${regex}`,
      string,
      regex.toString()
    );
  }
}

export function assertIncludes(collection, item, message) {
  const contains = Array.isArray(collection) || typeof collection === "string"
    ? collection.includes(item)
    : collection instanceof Set
      ? collection.has(item)
      : item in collection;
  if (!contains) {
    throw new AssertionError(
      `${message || "Collection does not include item"} -> Item: ${JSON.stringify(item)}`,
      collection,
      item
    );
  }
}

export function assertGreaterOrEqual(actual, expected, message) {
  if (actual < expected) {
    throw new AssertionError(
      `${message || "Expected value to be >= threshold"} -> Actual: ${actual} < Expected: ${expected}`,
      actual,
      expected
    );
  }
}

export function assertLessOrEqual(actual, expected, message) {
  if (actual > expected) {
    throw new AssertionError(
      `${message || "Expected value to be <= threshold"} -> Actual: ${actual} > Expected: ${expected}`,
      actual,
      expected
    );
  }
}

export async function assertRejects(promiseFn, errorPattern, message) {
  let threw = false;
  let thrownError = null;
  try {
    await promiseFn();
  } catch (err) {
    threw = true;
    thrownError = err;
  }
  if (!threw) {
    throw new AssertionError(message || "Expected async function to reject, but it resolved", null, errorPattern);
  }
  if (errorPattern) {
    const errText = thrownError instanceof Error ? thrownError.message : String(thrownError);
    if (errorPattern instanceof RegExp) {
      if (!errorPattern.test(errText)) {
        throw new AssertionError(`Error message "${errText}" does not match pattern ${errorPattern}`, errText, errorPattern);
      }
    } else if (typeof errorPattern === "string") {
      if (!errText.includes(errorPattern)) {
        throw new AssertionError(`Error message "${errText}" does not contain "${errorPattern}"`, errText, errorPattern);
      }
    }
  }
}

// Test Registry
class TestSuiteRegistry {
  constructor() {
    this.suites = [];
    this.currentSuite = null;
  }

  describe(name, fn) {
    const suite = {
      name,
      tests: [],
      beforeEachFns: [],
      afterEachFns: [],
    };
    this.suites.push(suite);
    const prevSuite = this.currentSuite;
    this.currentSuite = suite;
    fn();
    this.currentSuite = prevSuite;
  }

  it(description, fn) {
    if (!this.currentSuite) {
      this.describe("Default Suite", () => {
        this.it(description, fn);
      });
      return;
    }
    this.currentSuite.tests.push({
      description,
      fn,
    });
  }

  beforeEach(fn) {
    if (this.currentSuite) {
      this.currentSuite.beforeEachFns.push(fn);
    }
  }

  afterEach(fn) {
    if (this.currentSuite) {
      this.currentSuite.afterEachFns.push(fn);
    }
  }

  clear() {
    this.suites = [];
    this.currentSuite = null;
  }
}

export const registry = new TestSuiteRegistry();

export const describe = (name, fn) => {
  if (typeof globalThis.describe === "function" && globalThis.describe !== describe) {
    return globalThis.describe(name, fn);
  }
  return registry.describe(name, fn);
};

export const it = (desc, fn) => {
  if (typeof globalThis.it === "function" && globalThis.it !== it) {
    return globalThis.it(desc, fn);
  }
  return registry.it(desc, fn);
};

export const test = it;

export const beforeEach = (fn) => {
  if (typeof globalThis.beforeEach === "function" && globalThis.beforeEach !== beforeEach) {
    return globalThis.beforeEach(fn);
  }
  return registry.beforeEach(fn);
};

export const afterEach = (fn) => {
  if (typeof globalThis.afterEach === "function" && globalThis.afterEach !== afterEach) {
    return globalThis.afterEach(fn);
  }
  return registry.afterEach(fn);
};

export async function runRegisteredSuites(options = {}) {
  const verbose = options.verbose ?? true;
  let passedCount = 0;
  let failedCount = 0;
  const results = [];
  const startTime = Date.now();

  for (const suite of registry.suites) {
    const suiteResult = {
      name: suite.name,
      tests: [],
      passed: 0,
      failed: 0,
      durationMs: 0,
    };
    const suiteStart = Date.now();

    for (const testItem of suite.tests) {
      const testStart = Date.now();
      let error = null;
      try {
        for (const b of suite.beforeEachFns) {
          await b();
        }
        await testItem.fn();
        for (const a of suite.afterEachFns) {
          await a();
        }
        passedCount++;
        suiteResult.passed++;
      } catch (err) {
        failedCount++;
        suiteResult.failed++;
        error = err;
      }
      const durationMs = Date.now() - testStart;
      suiteResult.tests.push({
        description: testItem.description,
        passed: error === null,
        error,
        durationMs,
      });
    }

    suiteResult.durationMs = Date.now() - suiteStart;
    results.push(suiteResult);
  }

  const totalDurationMs = Date.now() - startTime;
  return {
    totalSuites: registry.suites.length,
    totalTests: passedCount + failedCount,
    passedCount,
    failedCount,
    totalDurationMs,
    results,
  };
}
