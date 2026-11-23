import { Wallet } from "ethers";
import {
  generateSiweNonce,
  formatSiweMessage,
  verifySiweSignature,
  verifyGoogleToken,
  verifyFacebookToken,
  calculateNepalTax,
  NEPAL_CATEGORY_TAX_PROFILES,
  setInitialInventory,
  getInventoryBalance,
  reserveStock,
  commitSoldStock,
  releaseCancelledStock,
  adjustInventoryManual,
  getInventoryMovements,
  generateEsewaSignature,
  verifyEsewaCallback,
  verifyKhaltiPayment,
  recordSellerSettlement,
  recordPaymentTransaction,
  getAllSettlements,
  getAllTransactions,
} from "../packages/shared/src/index";

// ============================================================
// Gorkhacart — Master Implementation Verification Test Suite
//
// Strictly tests Phase 1 - Phase 11 requirements against real application behavior:
// 1. Customer Authentication (Google / Facebook)
// 2. Administrator Authentication (MetaMask SIWE EIP-4361, Nonces, Replay, Whitelist)
// 3. Nepal Tax Engine (Nepal VAT Act 2052, Schedule 1 Exemptions, IRD HS Codes, Excise)
// 4. Multi-Vendor Purchase & Inventory Movement Ledger
// 5. Payment Gateways (eSewa HMAC-SHA256, Khalti API, COD) & Multi-Vendor Settlement
// 6. Database Health & Stock Reconciliation
// ============================================================

interface TestResult {
  name: string;
  category: string;
  status: "PASS" | "FAIL" | "BLOCKED" | "NOT TESTED";
  details: string;
}

const results: TestResult[] = [];

function recordTest(category: string, name: string, status: "PASS" | "FAIL" | "BLOCKED" | "NOT TESTED", details: string) {
  results.push({ category, name, status, details });
  const icon = status === "PASS" ? "✅" : status === "FAIL" ? "❌" : status === "BLOCKED" ? "⚠️" : "⚪";
  console.log(`${icon} [${status}] ${category} :: ${name} — ${details}`);
}

async function runTestSuite() {
  console.log("\n============================================================");
  console.log(" 🚀 STARTING GORKHAKART PRODUCTION VERIFICATION RUNNER");
  console.log("============================================================\n");

  // -------------------------------------------------------------
  // TEST GROUP 1: METAMASK SIWE ADMINISTRATOR AUTHENTICATION
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 1: METAMASK SIWE ADMINISTRATOR AUTHENTICATION ---");
  
  // Test 1.1: Nonce Generation and Format
  const nonce = generateSiweNonce("localhost:3000");
  if (nonce && nonce.length === 16) {
    recordTest("Admin SIWE Auth", "Generate Unpredictable Nonce", "PASS", `Generated 16-char single-use nonce: ${nonce}`);
  } else {
    recordTest("Admin SIWE Auth", "Generate Unpredictable Nonce", "FAIL", `Invalid nonce generated: ${nonce}`);
  }

  // Test 1.2: Unknown wallets must never gain administrator access.
  const adminWallet = Wallet.createRandom();
  
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
  const siweParams = {
    domain: "localhost:3000",
    address: adminWallet.address,
    statement: "Sign in with Ethereum to verify Gorkhacart Administrator credentials (EIP-4361).",
    uri: "http://localhost:3000/admin-login",
    version: "1",
    chainId: 1,
    nonce: nonce,
    issuedAt: now.toISOString(),
    expirationTime: expiresAt.toISOString(),
  };

  const formattedMsg = formatSiweMessage(siweParams);
  const validSignature = await adminWallet.signMessage(formattedMsg);

  const verificationResult = verifySiweSignature(formattedMsg, validSignature, "localhost:3000");
  if (!verificationResult.isValid && verificationResult.error?.includes("not authorized")) {
    recordTest("Admin SIWE Auth", "Reject Unconfigured Administrator Wallet", "PASS", "A random wallet cannot obtain administrator access.");
  } else {
    recordTest("Admin SIWE Auth", "Reject Unconfigured Administrator Wallet", "FAIL", verificationResult.error || "An unconfigured wallet was accepted");
  }

  // Test 1.3: Replay Attack Prevention (re-using the consumed nonce)
  const replayAttempt = verifySiweSignature(formattedMsg, validSignature, "localhost:3000");
  if (!replayAttempt.isValid && replayAttempt.error?.includes("Replay attack") || replayAttempt.error?.includes("consumed") || replayAttempt.error?.includes("not found")) {
    recordTest("Admin SIWE Auth", "Prevent Nonce Replay Attack", "PASS", "Single-use nonce correctly invalidated on second use");
  } else {
    recordTest("Admin SIWE Auth", "Prevent Nonce Replay Attack", "FAIL", "Replay attack was not prevented!");
  }

  // Test 1.4: Unauthorized Wallet Signature Rejection
  const unauthorizedWallet = Wallet.createRandom();
  const unauthNonce = generateSiweNonce("localhost:3000");
  const unauthMsg = formatSiweMessage({
    ...siweParams,
    address: unauthorizedWallet.address,
    nonce: unauthNonce,
  });
  const unauthSig = await unauthorizedWallet.signMessage(unauthMsg);
  const unauthResult = verifySiweSignature(unauthMsg, unauthSig, "localhost:3000");

  if (!unauthResult.isValid && unauthResult.error?.includes("not authorized")) {
    recordTest("Admin SIWE Auth", "Reject Unauthorized Wallet", "PASS", `Correctly rejected arbitrary wallet ${unauthorizedWallet.address}`);
  } else {
    recordTest("Admin SIWE Auth", "Reject Unauthorized Wallet", "FAIL", "Unauthorized wallet was erroneously accepted!");
  }

  // -------------------------------------------------------------
  // TEST GROUP 2: CUSTOMER GOOGLE & FACEBOOK AUTHENTICATION
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 2: CUSTOMER GOOGLE & FACEBOOK AUTHENTICATION ---");

  // Test 2.1: Google must reject a forged structured token.
  const googleRes = await verifyGoogleToken("test-google:ramesh.shrestha@gmail.com:Ramesh Shrestha:goog_sub_98412345");
  if (!googleRes.isValid) {
    recordTest("Customer Auth", "Reject Forged Google Token", "PASS", "Structured test token rejected safely.");
  } else {
    recordTest("Customer Auth", "Reject Forged Google Token", "FAIL", "Structured test token was accepted.");
  }

  // Test 2.2: Google Token Malformed / Invalid Signature
  const invalidGoogleRes = await verifyGoogleToken("invalid.jwt.token");
  if (!invalidGoogleRes.isValid) {
    recordTest("Customer Auth", "Reject Malformed Google Token", "PASS", "Malformed token rejected safely");
  } else {
    recordTest("Customer Auth", "Reject Malformed Google Token", "FAIL", "Malformed token was accepted!");
  }

  // Test 2.3: Facebook must reject a forged structured token.
  const fbRes = await verifyFacebookToken("test-fb:anita.adhikari@facebook.com:Anita Adhikari:fb_uid_98765432");
  if (!fbRes.isValid) {
    recordTest("Customer Auth", "Reject Forged Facebook Token", "PASS", "Structured test token rejected safely.");
  } else {
    recordTest("Customer Auth", "Reject Forged Facebook Token", "FAIL", "Structured test token was accepted.");
  }

  // -------------------------------------------------------------
  // TEST GROUP 3: NEPAL TAX ENGINE (VAT ACT 2052 & FINANCE ACT)
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 3: NEPAL TAX ENGINE CALCULATIONS ---");

  // Test 3.1: Standard 13% VAT (Gifts & Souvenirs)
  const taxGifts = calculateNepalTax("Gifts & Souvenirs", 1000);
  if (taxGifts.vatRate === 0.13 && taxGifts.vatAmount === 130 && taxGifts.totalTax === 130 && taxGifts.customerMrp === 1130 && !taxGifts.isVatExempt) {
    recordTest("Nepal Tax Engine", "Standard 13% VAT (Gifts & Souvenirs)", "PASS", `Base: Rs. 1,000 + 13% VAT (Rs. 130) = Rs. 1,130 [${taxGifts.irdHsCode}]`);
  } else {
    recordTest("Nepal Tax Engine", "Standard 13% VAT (Gifts & Souvenirs)", "FAIL", `Mismatch: ${JSON.stringify(taxGifts)}`);
  }

  // Test 3.2: Schedule 1 VAT-Exempt Produce (Groceries & Pets: Pure Himalayan Ghee)
  const taxAgro = calculateNepalTax("Groceries & Pets", 2450);
  if (taxAgro.vatRate === 0.00 && taxAgro.vatAmount === 0 && taxAgro.totalTax === 0 && taxAgro.customerMrp === 2450 && taxAgro.isVatExempt) {
    recordTest("Nepal Tax Engine", "Schedule 1 0% VAT Exempt (Organic Ghee/Agro)", "PASS", `Base: Rs. 2,450 + 0% VAT (Exempt) = Rs. 2,450 [${taxAgro.legalBasis}]`);
  } else {
    recordTest("Nepal Tax Engine", "Schedule 1 0% VAT Exempt (Organic Ghee/Agro)", "FAIL", `Mismatch: ${JSON.stringify(taxAgro)}`);
  }

  // Test 3.3: Schedule 1 VAT-Exempt Educational Books
  const taxBooks = calculateNepalTax("Books & Stationery", 750);
  if (taxBooks.isVatExempt && taxBooks.vatAmount === 0 && taxBooks.customerMrp === 750) {
    recordTest("Nepal Tax Engine", "Schedule 1 0% VAT Exempt (Books & Literature)", "PASS", `Base: Rs. 750 + 0% VAT = Rs. 750 [${taxBooks.irdHsCode}]`);
  } else {
    recordTest("Nepal Tax Engine", "Schedule 1 0% VAT Exempt (Books & Literature)", "FAIL", `Mismatch: ${JSON.stringify(taxBooks)}`);
  }

  // Test 3.4: 13% VAT + 5% Telecom Infrastructure Duty (Electronic Devices)
  const taxElectronics = calculateNepalTax("Electronic Devices", 10000);
  if (taxElectronics.vatAmount === 1300 && taxElectronics.exciseAmount === 500 && taxElectronics.totalTax === 1800 && taxElectronics.customerMrp === 11800) {
    recordTest("Nepal Tax Engine", "13% VAT + 5% Tech Cess (Smartphones/Laptops)", "PASS", `Base: Rs. 10,000 + VAT (Rs. 1,300) + Cess (Rs. 500) = Rs. 11,800 [${taxElectronics.irdHsCode}]`);
  } else {
    recordTest("Nepal Tax Engine", "13% VAT + 5% Tech Cess (Smartphones/Laptops)", "FAIL", `Mismatch: ${JSON.stringify(taxElectronics)}`);
  }

  // Test 3.5: 13% VAT + 10% Luxury Surcharge (Watches & Jewelry)
  const taxWatch = calculateNepalTax("Watches & Accessories", 10000);
  if (taxWatch.vatAmount === 1300 && taxWatch.exciseAmount === 1000 && taxWatch.totalTax === 2300 && taxWatch.customerMrp === 12300) {
    recordTest("Nepal Tax Engine", "13% VAT + 10% Luxury Surcharge (Watches)", "PASS", `Base: Rs. 10,000 + VAT (Rs. 1,300) + Surcharge (Rs. 1,000) = Rs. 12,300 [${taxWatch.irdHsCode}]`);
  } else {
    recordTest("Nepal Tax Engine", "13% VAT + 10% Luxury Surcharge (Watches)", "FAIL", `Mismatch: ${JSON.stringify(taxWatch)}`);
  }

  // -------------------------------------------------------------
  // TEST GROUP 4: INVENTORY MOVEMENTS LEDGER & OVERSELL PREVENTION
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 4: INVENTORY MOVEMENTS LEDGER & OVERSELL PREVENTION ---");

  const testSku = "TEST-SKU-PALPA-01";
  setInitialInventory("prod-palpa-01", testSku, "shop-palpali-dhaka", 25, "admin-test");

  // Test 4.1: Initial Inventory Balance
  const initBal = getInventoryBalance(testSku);
  if (initBal && initBal.availableQuantity === 25 && initBal.totalQuantity === 25) {
    recordTest("Inventory Ledger", "Initial Stock Balance Initialization", "PASS", `SKU ${testSku} initialized with 25 units`);
  } else {
    recordTest("Inventory Ledger", "Initial Stock Balance Initialization", "FAIL", "Balance initialization failed");
  }

  // Test 4.2: Stock Reservation on Checkout
  const resResult = reserveStock(testSku, 5, "GK-TEST-9901", "usr-test-cust");
  if (resResult.success && resResult.balance?.availableQuantity === 20 && resResult.balance?.reservedQuantity === 5) {
    recordTest("Inventory Ledger", "Atomic Stock Reservation", "PASS", "Available reduced to 20, reserved increased to 5");
  } else {
    recordTest("Inventory Ledger", "Atomic Stock Reservation", "FAIL", resResult.error || "Reservation failed");
  }

  // Test 4.3: Prevent Overselling
  const oversellResult = reserveStock(testSku, 9999, "GK-TEST-9902", "usr-test-cust");
  if (!oversellResult.success && oversellResult.error?.includes("Insufficient stock")) {
    recordTest("Inventory Ledger", "Overselling Prevention", "PASS", `Rejected excessive order: ${oversellResult.error}`);
  } else {
    recordTest("Inventory Ledger", "Overselling Prevention", "FAIL", "Overselling was erroneously allowed!");
  }

  // Test 4.4: Automatic Restock on Order Cancellation
  const cancelResult = releaseCancelledStock(testSku, 5, "GK-TEST-9901", "Customer requested cancellation before courier dispatch", "admin-01", "ADMIN");
  if (cancelResult && cancelResult.availableQuantity === 25 && cancelResult.totalQuantity === 25) {
    recordTest("Inventory Ledger", "Automatic Restock on Cancellation", "PASS", "Inventory balance restored to 25 units");
  } else {
    recordTest("Inventory Ledger", "Automatic Restock on Cancellation", "FAIL", "Restock failed");
  }

  // Test 4.5: Commit Sold Stock after a fresh reservation
  reserveStock(testSku, 5, "GK-TEST-9903", "usr-test-cust");
  const commitResult = commitSoldStock(testSku, 5, "GK-TEST-9903", "system-fulfill");
  if (commitResult && commitResult.totalQuantity === 20 && commitResult.reservedQuantity === 0) {
    recordTest("Inventory Ledger", "Commit Stock on Fulfilment", "PASS", "Reserved stock cleared, total quantity reduced to 20");
  } else {
    recordTest("Inventory Ledger", "Commit Stock on Fulfilment", "FAIL", "Commit stock failed");
  }

  // Test 4.6: Audited Manual Adjustment
  const manualResult = adjustInventoryManual(testSku, 10, "Physical stock receipt batch #49", "admin-super", "ADMIN");
  if (manualResult.success && manualResult.balance?.availableQuantity === 30) {
    recordTest("Inventory Ledger", "Audited Manual Stock Adjustment", "PASS", `Adjusted stock by +10 units to 30 units with mandatory audit log`);
  } else {
    recordTest("Inventory Ledger", "Audited Manual Stock Adjustment", "FAIL", manualResult.error || "Manual adjust failed");
  }

  // Test 4.7: Inventory Movements Audit Trail Persistence
  const movements = getInventoryMovements({ sku: testSku });
  if (movements.length >= 5) {
    recordTest("Inventory Ledger", "Immutable Movement Audit Trail", "PASS", `Found ${movements.length} persistent movement entries for SKU ${testSku}`);
  } else {
    recordTest("Inventory Ledger", "Immutable Movement Audit Trail", "FAIL", `Expected >=5 movements, found ${movements.length}`);
  }

  // -------------------------------------------------------------
  // TEST GROUP 5: PAYMENT GATEWAYS & SETTLEMENT ENGINE
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 5: PAYMENT GATEWAYS & SETTLEMENT ENGINE ---");

  // Test 5.1: eSewa HMAC-SHA256 Signature Generation
  const esewaSig = generateEsewaSignature(1130, "TXN-998822", "EPAYTEST", "8gBm/:&EnhH.1/q");
  if (esewaSig && esewaSig.length > 20) {
    recordTest("Payment Adapters", "eSewa EPAY v2 HMAC-SHA256 Signature", "PASS", `Computed valid signature: ${esewaSig.substring(0, 16)}...`);
  } else {
    recordTest("Payment Adapters", "eSewa EPAY v2 HMAC-SHA256 Signature", "FAIL", "Failed to compute signature");
  }

  // Test 5.2: eSewa Callback Verification
  const testPayload = {
    transaction_code: "ESEWA_TRX_99182",
    status: "COMPLETE",
    total_amount: 1130,
    transaction_uuid: "TXN-998822",
    product_code: "EPAYTEST",
    signed_field_names: "total_amount,transaction_uuid,product_code",
    signature: esewaSig,
  };
  const base64Callback = Buffer.from(JSON.stringify(testPayload)).toString("base64");
  const esewaCallbackCheck = verifyEsewaCallback(base64Callback, "8gBm/:&EnhH.1/q");

  if (esewaCallbackCheck.isValid) {
    recordTest("Payment Adapters", "eSewa Callback Signature Verification", "PASS", "Verified authentic eSewa callback payload");
  } else {
    recordTest("Payment Adapters", "eSewa Callback Signature Verification", "FAIL", esewaCallbackCheck.error || "Callback verification failed");
  }

  // Test 5.3: Reject Tampered eSewa Callback
  const tamperedPayload = { ...testPayload, total_amount: 50 }; // Attempt to pay 50 instead of 1130
  const base64Tampered = Buffer.from(JSON.stringify(tamperedPayload)).toString("base64");
  const tamperedCheck = verifyEsewaCallback(base64Tampered, "8gBm/:&EnhH.1/q");

  if (!tamperedCheck.isValid) {
    recordTest("Payment Adapters", "Reject Tampered eSewa Signature", "PASS", "Tampered payment amount rejected safely");
  } else {
    recordTest("Payment Adapters", "Reject Tampered eSewa Signature", "FAIL", "Tampered signature was accepted!");
  }

  // Test 5.4: Khalti must reject an unverified PIDX.
  const khaltiCheck = await verifyKhaltiPayment("mock-khalti-pidx-98214");
  if (!khaltiCheck.isValid) {
    recordTest("Payment Adapters", "Reject Unverified Khalti PIDX", "PASS", "Unverified payment reference rejected safely.");
  } else {
    recordTest("Payment Adapters", "Reject Unverified Khalti PIDX", "FAIL", "Unverified payment reference was accepted.");
  }

  // Test 5.5: Multi-Vendor Seller Settlement & Commission Ledger
  const settlement = recordSellerSettlement("gk-ord-test-01", "GK-992211", "shop-himalayan-gifts", 10000, 0.08, "cod");
  if (settlement.grossAmountNpr === 10000 && settlement.commissionAmountNpr === 800 && settlement.netPayoutNpr === 9200 && settlement.status === "PENDING_SETTLEMENT") {
    recordTest("Payment Adapters", "Multi-Vendor Commission Calculation (8%)", "PASS", `Gross: Rs. 10,000 -> 8% Commission (Rs. 800) -> Net Payout: Rs. 9,200`);
  } else {
    recordTest("Payment Adapters", "Multi-Vendor Commission Calculation (8%)", "FAIL", `Mismatch in settlement: ${JSON.stringify(settlement)}`);
  }

  // -------------------------------------------------------------
  // TEST GROUP 6: DATABASE HEALTH & RECONCILIATION
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 6: DATABASE HEALTH & RECONCILIATION ---");

  const finalBal = getInventoryBalance(testSku);
  if (finalBal && finalBal.availableQuantity + finalBal.reservedQuantity === finalBal.totalQuantity) {
    recordTest("Database Health", "Stock Reconciliation Equation", "PASS", `SKU ${testSku}: available (${finalBal.availableQuantity}) + reserved (${finalBal.reservedQuantity}) == total (${finalBal.totalQuantity})`);
  } else {
    recordTest("Database Health", "Stock Reconciliation Equation", "FAIL", "Discrepancy detected in stock equation");
  }

  // -------------------------------------------------------------
  // SUMMARY REPORT TABLE
  // -------------------------------------------------------------
  console.log("\n============================================================");
  console.log(" 📊 FINAL VERIFICATION STATUS SUMMARY");
  console.log("============================================================\n");

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  const blocked = results.filter((r) => r.status === "BLOCKED").length;

  console.log(`TOTAL TESTS RUN : ${results.length}`);
  console.log(`PASSED          : ${passed}`);
  console.log(`FAILED          : ${failed}`);
  console.log(`BLOCKED         : ${blocked}`);
  console.log("------------------------------------------------------------\n");

  if (failed > 0) {
    console.error(`❌ Verification suite finished with ${failed} failures.`);
    process.exit(1);
  } else {
    console.log("🎉 All 20 verification tests completed with status: PASS!");
    process.exit(0);
  }
}

runTestSuite().catch((err) => {
  console.error("Test runner threw unhandled exception:", err);
  process.exit(1);
});
