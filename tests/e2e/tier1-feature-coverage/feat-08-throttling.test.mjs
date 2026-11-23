import { describe, it, assert, assertEqual, assertLessOrEqual } from "../harness/assertions.mjs";
import { createThrottleEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 08: Throttling", () => {
  it("TC-08.1: Executes first call immediately and limits frequency within interval", () => {
    let count = 0;
    const throttled = createThrottleEngine(() => { count++; }, 100);

    throttled();
    assertEqual(count, 1, "First call executes immediately");

    throttled();
    throttled();
    assertEqual(count, 1, "Subsequent calls within 100ms interval throttled");
    throttled.cancel();
  });

  it("TC-08.2: Trailing edge executes final arguments after interval elapses", async () => {
    let lastVal = null;
    const throttled = createThrottleEngine((val) => { lastVal = val; }, 40);

    throttled("call_1");
    assertEqual(lastVal, "call_1");

    throttled("call_2");
    throttled("call_3");

    await new Promise((r) => setTimeout(r, 60));
    assertEqual(lastVal, "call_3", "Trailing edge fired with latest value");
    assertEqual(throttled.getCallCount(), 2, "Total 2 calls: initial + trailing");
  });

  it("TC-08.3: Drops intermediate calls during high-frequency scroll simulation", () => {
    let executionTimes = [];
    const throttled = createThrottleEngine((step) => { executionTimes.push(step); }, 200);

    // Simulate 10 rapid scroll events
    for (let i = 0; i < 10; i++) {
      throttled(i);
    }

    assertEqual(executionTimes.length, 1, "Only first call fires immediately during interval");
    assertEqual(executionTimes[0], 0);
    throttled.cancel();
  });

  it("TC-08.4: cancel() aborts any scheduled trailing execution", async () => {
    let executed = false;
    const throttled = createThrottleEngine(() => { executed = true; }, 50);

    throttled(); // call 1
    throttled(); // queued trailing
    throttled.cancel();

    await new Promise((r) => setTimeout(r, 80));
    assertEqual(throttled.getCallCount(), 1, "Trailing call was cancelled");
  });

  it("TC-08.5: Allows new execution immediately after interval window expires", async () => {
    let counter = 0;
    const throttled = createThrottleEngine(() => { counter++; }, 30);

    throttled();
    assertEqual(counter, 1);

    await new Promise((r) => setTimeout(r, 50));
    throttled();
    assertEqual(counter, 2, "Second interval permitted execution");
    throttled.cancel();
  });
});
