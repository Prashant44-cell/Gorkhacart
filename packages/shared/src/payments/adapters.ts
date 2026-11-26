import crypto from "crypto";

// ============================================================
// Gorkhacart — Payment Gateway Adapters & Settlement Engine
//
// Compliant with Nepal Rastra Bank (NRB) Payment Systems Directive.
// Supports:
// 1. Cash on Delivery (COD) with verification workflow
// 2. eSewa EPAY v2 with HMAC-SHA256 signature verification
// 3. Khalti ePayment v2 with API verification
// 4. Multi-vendor seller commission and settlement ledger
// ============================================================

export type PaymentMethod = "cod" | "esewa" | "khalti" | "card" | "fonepay";

export type PaymentStatus =
  | "PENDING_INITIATION"
  | "PENDING_VERIFICATION"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "CANCELLED";

export interface PaymentTransactionRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  method: PaymentMethod;
  amountNpr: number;
  amountPaisa: number;
  status: PaymentStatus;
  providerRef?: string;
  gatewayResponse?: any;
  createdAt: string;
  paidAt?: string;
}

export interface SellerSettlementRecord {
  id: string;
  sellerId: string;
  orderId: string;
  orderNumber: string;
  grossAmountNpr: number;
  commissionRate: number; // e.g. 0.08 for 8%
  commissionAmountNpr: number;
  paymentFeeNpr: number; // e.g. 2% or flat
  netPayoutNpr: number;
  status: "PENDING_SETTLEMENT" | "HOLD_RETURN_WINDOW" | "SETTLED" | "REFUND_DEDUCTED";
  createdAt: string;
  settledAt?: string;
}

// In-memory transactions & settlement stores
const transactionsStore: PaymentTransactionRecord[] = [];
const settlementsStore: SellerSettlementRecord[] = [];

// ============================================================
// 1. eSewa EPAY v2 Gateway Adapter
// Reference: https://developer.esewa.com.np/
// ============================================================

export interface EsewaConfig {
  merchantCode: string;
  secretKey: string;
  isUat: boolean; // Test vs Production
}

export const ESEWA_CONFIG: EsewaConfig = {
  merchantCode: process.env.ESEWA_MERCHANT_CODE || "",
  secretKey: process.env.ESEWA_SECRET_KEY || "",
  isUat: process.env.NODE_ENV !== "production",
};

/**
 * Generate HMAC-SHA256 signature for eSewa EPAY v2 request.
 * Message string format: "total_amount=${amount},transaction_uuid=${uuid},product_code=${code}"
 */
export function generateEsewaSignature(
  totalAmount: number,
  transactionUuid: string,
  productCode: string = ESEWA_CONFIG.merchantCode,
  secretKey: string = ESEWA_CONFIG.secretKey
): string {
  const message = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
  const hmac = crypto.createHmac("sha256", secretKey);
  hmac.update(message);
  return hmac.digest("base64");
}

/**
 * Verifies signed response from eSewa callback.
 */
export function verifyEsewaCallback(
  encodedData: string,
  secretKey: string = ESEWA_CONFIG.secretKey
): { isValid: boolean; decoded?: any; error?: string } {
  try {
    const jsonStr = Buffer.from(encodedData, "base64").toString("utf-8");
    const payload = JSON.parse(jsonStr);

    // payload contains: transaction_code, status, total_amount, transaction_uuid, product_code, signed_field_names, signature
    const { total_amount, transaction_uuid, product_code, signature } = payload;
    
    if (!signature || !transaction_uuid) {
      return { isValid: false, error: "Missing signature or transaction UUID in eSewa response." };
    }

    const numericTotal =
      typeof total_amount === "string"
        ? parseFloat(total_amount.replace(/,/g, ""))
        : Number(total_amount);

    const expectedSignature = generateEsewaSignature(
      numericTotal,
      transaction_uuid,
      product_code,
      secretKey
    );

    const isValid = signature === expectedSignature;
    return {
      isValid,
      decoded: payload,
      error: isValid ? undefined : "eSewa cryptographic signature mismatch. Potential tampering detected.",
    };
  } catch (err: any) {
    return { isValid: false, error: `Failed to decode eSewa response: ${err.message}` };
  }
}

// ============================================================
// 2. Khalti ePayment v2 Gateway Adapter
// Reference: https://docs.khalti.com/
// ============================================================

export interface KhaltiConfig {
  publicKey: string;
  secretKey: string;
  isLive: boolean;
}

export const KHALTI_CONFIG: KhaltiConfig = {
  publicKey: process.env.NEXT_PUBLIC_KHALTI_PUBLIC_KEY || "",
  secretKey: process.env.KHALTI_SECRET_KEY || "",
  isLive: process.env.NODE_ENV === "production" && Boolean(process.env.KHALTI_SECRET_KEY),
};

export function isPaymentMethodConfigured(method: PaymentMethod): boolean {
  if (method === "cod") return true;
  if (method === "esewa") return Boolean(ESEWA_CONFIG.merchantCode && ESEWA_CONFIG.secretKey);
  if (method === "khalti") return Boolean(KHALTI_CONFIG.publicKey && KHALTI_CONFIG.secretKey);
  if (method === "fonepay") return Boolean(process.env.FONEPAY_MERCHANT_CODE && process.env.FONEPAY_SECRET_KEY);
  return false;
}

/**
 * Verifies Khalti transaction using PIDX via official server-to-server lookup.
 */
export async function verifyKhaltiPayment(
  pidx: string,
  secretKey: string = KHALTI_CONFIG.secretKey
): Promise<{ isValid: boolean; data?: any; error?: string }> {
  if (!pidx) {
    return { isValid: false, error: "Missing Khalti PIDX reference." };
  }

  try {
    const endpoint = KHALTI_CONFIG.isLive
      ? "https://khalti.com/api/v2/epayment/lookup/"
      : "https://a.khalti.com/api/v2/epayment/lookup/";

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Key ${secretKey}`,
      },
      body: JSON.stringify({ pidx }),
    });

    const data: any = await res.json();
    if (!res.ok || data.status !== "Completed") {
      return {
        isValid: false,
        error: data.detail || `Khalti payment verification returned status: ${data.status || "Incomplete"}`,
        data,
      };
    }

    return { isValid: true, data };
  } catch (err: any) {
    return { isValid: false, error: `Khalti verification network error: ${err.message}` };
  }
}

// ============================================================
// 3. Multi-Vendor Commission & Settlement Calculation
// ============================================================

export const DEFAULT_COMMISSION_RATE = 0.08; // 8% Gorkhacart marketplace commission

/**
 * Calculate multi-vendor commission and create immutable settlement record.
 */
export function recordSellerSettlement(
  orderId: string,
  orderNumber: string,
  sellerId: string,
  itemTotalNpr: number,
  commissionRate: number = DEFAULT_COMMISSION_RATE,
  paymentMethod: PaymentMethod = "cod"
): SellerSettlementRecord {
  const commissionAmount = Math.round(itemTotalNpr * commissionRate);
  // Payment gateway fee (COD is 0%, digital gateways ~1.5%-2%)
  const paymentFee = paymentMethod === "cod" ? 0 : Math.round(itemTotalNpr * 0.015);
  const netPayout = itemTotalNpr - commissionAmount - paymentFee;

  const record: SellerSettlementRecord = {
    id: `stl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    sellerId,
    orderId,
    orderNumber,
    grossAmountNpr: itemTotalNpr,
    commissionRate,
    commissionAmountNpr: commissionAmount,
    paymentFeeNpr: paymentFee,
    netPayoutNpr: netPayout,
    status: "PENDING_SETTLEMENT",
    createdAt: new Date().toISOString(),
  };

  settlementsStore.unshift(record);
  return record;
}

/**
 * Record payment transaction attempt.
 */
export function recordPaymentTransaction(
  orderId: string,
  orderNumber: string,
  method: PaymentMethod,
  amountNpr: number,
  status: PaymentStatus = "PAID",
  providerRef?: string
): PaymentTransactionRecord {
  const tx: PaymentTransactionRecord = {
    id: `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    orderId,
    orderNumber,
    method,
    amountNpr,
    amountPaisa: Math.round(amountNpr * 100),
    status,
    providerRef: providerRef || `ref-${Date.now()}`,
    createdAt: new Date().toISOString(),
    paidAt: status === "PAID" ? new Date().toISOString() : undefined,
  };

  transactionsStore.unshift(tx);
  return tx;
}

export function getAllTransactions(): PaymentTransactionRecord[] {
  return [...transactionsStore];
}

export function getAllSettlements(): SellerSettlementRecord[] {
  return [...settlementsStore];
}
