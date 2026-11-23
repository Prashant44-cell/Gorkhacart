import { describe, it, assert, assertEqual } from "../harness/assertions.mjs";
import { createDebounceEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 07: Debouncing", () => {
  it("TC-07.1: Trailing debounce executes only after the delay period has elapsed", async () => {
    let callVal = null;
    const debounced = createDebounceEngine((val) => { callVal = val; }, 30);

    debounced("first");
    debounced("second");
    debounced("third");

    assertEqual(debounced.getCallCount(), 0, "Should not execute synchronously");
    await new Promise((r) => setTimeout(r, 60));

    assertEqual(debounced.getCallCount(), 1, "Should execute exactly once");
    assertEqual(callVal, "third", "Should execute with the latest arguments");
  });

  it("TC-07.2: Leading option executes immediately on the first invocation", () => {
    let callVal = null;
    const debounced = createDebounceEngine((val) => { callVal = val; }, 50, { leading: true, trailing: false });

    debounced("immediate_call");
    assertEqual(debounced.getCallCount(), 1, "Executed immediately on leading edge");
    assertEqual(callVal, "immediate_call");

    debounced("ignored_call");
    assertEqual(debounced.getCallCount(), 1, "Subsequent calls during window ignored");
  });

  it("TC-07.3: cancel() aborts any pending scheduled invocation", async () => {
    let executed = false;
    const debounced = createDebounceEngine(() => { executed = true; }, 30);

    debounced();
    debounced.cancel();

    await new Promise((r) => setTimeout(r, 60));
    assertEqual(executed, false, "Pending invocation must not execute after cancel");
    assertEqual(debounced.getCallCount(), 0);
  });

  it("TC-07.4: flush() executes the pending invocation immediately", () => {
    let flushedVal = null;
    const debounced = createDebounceEngine((v) => { flushedVal = v; }, 100);

    debounced("urgent_payload");
    assertEqual(debounced.getCallCount(), 0);

    debounced.flush();
    assertEqual(debounced.getCallCount(), 1, "Executed immediately on flush");
    assertEqual(flushedVal, "urgent_payload");
  });

  it("TC-07.5: Handles rapid burst of 50 consecutive invocations cleanly with 1 trailing call", async () => {
    let finalArg = null;
    const debounced = createDebounceEngine((i) => { finalArg = i; }, 20);

    for (let i = 1; i <= 50; i++) {
      debounced(i);
    }

    await new Promise((r) => setTimeout(r, 50));
    assertEqual(debounced.getCallCount(), 1, "Burst coalesced into 1 execution");
    assertEqual(finalArg, 50, "Final arg matches last burst call");
  });
});
