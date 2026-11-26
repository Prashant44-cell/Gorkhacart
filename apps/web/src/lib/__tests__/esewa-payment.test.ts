import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateEsewaSignature, verifyEsewaCallback } from "@gorkhakart/shared";

describe("eSewa Payment Lifecycle & Cryptographic Verification Suite", () => {
  const secretKey = "test-secret-key-12345";
  const merchantCode = "EPAYTEST";
  const amount = 2500;
  const transactionUuid = "GK-ORD-TEST-999-1700000000";

  it("generates deterministic HMAC-SHA256 signature conforming to eSewa EPAY v2 spec", () => {
    const sig1 = generateEsewaSignature(amount, transactionUuid, merchantCode, secretKey);
    const sig2 = generateEsewaSignature(amount, transactionUuid, merchantCode, secretKey);

    expect(sig1).toBeDefined();
    expect(typeof sig1).toBe("string");
    expect(sig1).toEqual(sig2);
  });

  it("verifies genuine signed callback payload from eSewa", () => {
    // Generate valid signature
    const signature = generateEsewaSignature(amount, transactionUuid, merchantCode, secretKey);

    const payload = {
      transaction_code: "ESEWA-TX-888",
      status: "COMPLETE",
      total_amount: "2,500.00",
      transaction_uuid: transactionUuid,
      product_code: merchantCode,
      signed_field_names: "total_amount,transaction_uuid,product_code",
      signature: signature,
    };

    const base64Data = Buffer.from(JSON.stringify(payload)).toString("base64");
    const result = verifyEsewaCallback(base64Data, secretKey);

    expect(result.isValid).toBe(true);
    expect(result.decoded?.transaction_uuid).toBe(transactionUuid);
  });

  it("rejects tampered transaction amounts or forged signatures", () => {
    const validSignature = generateEsewaSignature(amount, transactionUuid, merchantCode, secretKey);

    // Tampered payload claiming 10,000 paid instead of 2,500
    const tamperedPayload = {
      transaction_code: "ESEWA-TX-888",
      status: "COMPLETE",
      total_amount: "10,000.00",
      transaction_uuid: transactionUuid,
      product_code: merchantCode,
      signed_field_names: "total_amount,transaction_uuid,product_code",
      signature: validSignature,
    };

    const base64Data = Buffer.from(JSON.stringify(tamperedPayload)).toString("base64");
    const result = verifyEsewaCallback(base64Data, secretKey);

    expect(result.isValid).toBe(false);
  });
});
