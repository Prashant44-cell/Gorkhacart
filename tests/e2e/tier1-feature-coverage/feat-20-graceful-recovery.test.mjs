import { describe, it, assert, assertEqual, assertRejects, assertLessOrEqual } from "../harness/assertions.mjs";
import { createAsyncRetryEngine } from "../harness/models.mjs";

describe("Tier 1 - Feature 20: Graceful Error Recovery", () => {
  it("TC-20.1: Resolves immediately when async operation succeeds on first attempt", async () => {
    const retryEngine = createAsyncRetryEngine(async () => {
      return { ok: true, data: "Nepal Catalog" };
    });

    const result = await retryEngine.execute();
    assertEqual(result.ok, true);
    assertEqual(retryEngine.getAttempts(), 0, "No retries needed");
  });

  it("TC-20.2: Retries failed network calls up to maxRetries before recovering", async () => {
    let callCount = 0;
    const retryEngine = createAsyncRetryEngine(
      async () => {
        callCount++;
        if (callCount < 3) {
          throw new Error("Temporary 503 Service Unavailable");
        }
        return { recovered: true };
      },
      { maxRetries: 3, baseDelayMs: 10, maxDelayMs: 50 }
    );

    const result = await retryEngine.execute();
    assertEqual(result.recovered, true);
    assertEqual(callCount, 3, "Succeeded on 3rd try");
    assertEqual(retryEngine.getAttempts(), 2, "2 retries performed");
  });

  it("TC-20.3: Safely throws last error when all retry attempts are exhausted", async () => {
    let callCount = 0;
    const retryEngine = createAsyncRetryEngine(
      async () => {
        callCount++;
        throw new Error("Persistent Database Connection Error");
      },
      { maxRetries: 2, baseDelayMs: 5, maxDelayMs: 20 }
    );

    await assertRejects(async () => {
      await retryEngine.execute();
    }, "Persistent Database Connection Error");

    assertEqual(callCount, 3, "Initial call + 2 retries = 3 calls total");
    assertEqual(retryEngine.getLastError().message, "Persistent Database Connection Error");
  });

  it("TC-20.4: Calculates exponential backoff bounded by maxDelayMs", () => {
    const retryEngine = createAsyncRetryEngine(async () => {}, {
      baseDelayMs: 100,
      maxDelayMs: 800,
    });

    for (let attempt = 0; attempt < 5; attempt++) {
      const delay = retryEngine.calculateDelay(attempt);
      assertLessOrEqual(delay, 800, "Calculated backoff delay must not exceed maxDelayMs");
    }
  });

  it("TC-20.5: Exposes retry state flags (isRetrying) during in-flight retries", async () => {
    let checkedRetrying = false;
    const retryEngine = createAsyncRetryEngine(
      async (attempt) => {
        if (attempt === 0) throw new Error("First fail");
        checkedRetrying = retryEngine.isRetrying();
        return { ok: true };
      },
      { maxRetries: 2, baseDelayMs: 10 }
    );

    await retryEngine.execute();
    assertEqual(checkedRetrying, true, "isRetrying must be true during second attempt");
    assertEqual(retryEngine.isRetrying(), false, "isRetrying must reset to false upon completion");
  });
});
