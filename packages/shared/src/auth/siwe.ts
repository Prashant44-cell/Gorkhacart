import { verifyMessage, getAddress } from "ethers";

// ============================================================
// Gorkhacart — EIP-4361 Sign-In with Ethereum (SIWE) Module
//
// Administrative authentication via MetaMask cryptographic signatures.
// Strictly enforces single-use nonces, domain binding, expiration timestamps,
// and role-based wallet authorization.
// ============================================================

export interface SiweMessageParams {
  domain: string;
  address: string;
  statement?: string;
  uri: string;
  version: string;
  chainId: number;
  nonce: string;
  issuedAt: string;
  expirationTime?: string;
  notBefore?: string;
}

export interface AdminWalletConfig {
  address: string;
  name: string;
  role: "ADMIN";
  addedAt: string;
  isActive: boolean;
}

// Wallets are deployment configuration. Never ship known development keys as production administrators.
export const AUTHORIZED_ADMIN_WALLETS: AdminWalletConfig[] = (process.env.AUTHORIZED_ADMIN_WALLETS || "")
  .split(",")
  .map((address) => address.trim().toLowerCase())
  .filter((address) => /^0x[a-f0-9]{40}$/.test(address))
  .map((address, index) => ({
    address,
    name: index === 0 ? "Gorkhacart Super Admin" : `Gorkhacart Administrator ${index + 1}`,
    role: "ADMIN",
    addedAt: new Date().toISOString(),
    isActive: true,
  }));

// Single-use nonce cache to prevent replay attacks (nonce -> { expiresAt, used })
interface StoredNonce {
  nonce: string;
  createdAt: number;
  expiresAt: number;
  used: boolean;
  domain: string;
}

const nonceStore = new Map<string, StoredNonce>();

/**
 * Generate a cryptographically random, unpredictable 16-character alphanumeric nonce.
 */
export function generateSiweNonce(domain: string = "localhost:3000", ttlMs: number = 5 * 60 * 1000): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const nonce = Array.from(bytes, (byte) => chars.charAt(byte % chars.length)).join("");

  const now = Date.now();
  nonceStore.set(nonce, {
    nonce,
    createdAt: now,
    expiresAt: now + ttlMs,
    used: false,
    domain,
  });

  // Prune expired nonces
  for (const [key, record] of nonceStore.entries()) {
    if (record.expiresAt < now) {
      nonceStore.delete(key);
    }
  }

  return nonce;
}

/**
 * Formats a SIWE message conforming to EIP-4361 standard.
 */
export function formatSiweMessage(params: SiweMessageParams): string {
  const statement = params.statement || "Sign in with Ethereum to access the Gorkhacart Administrative Control Center.";
  
  let message = `${params.domain} wants you to sign in with your Ethereum account:\n` +
    `${getAddress(params.address)}\n\n` +
    `${statement}\n\n` +
    `URI: ${params.uri}\n` +
    `Version: ${params.version}\n` +
    `Chain ID: ${params.chainId}\n` +
    `Nonce: ${params.nonce}\n` +
    `Issued At: ${params.issuedAt}`;

  if (params.expirationTime) {
    message += `\nExpiration Time: ${params.expirationTime}`;
  }
  if (params.notBefore) {
    message += `\nNot Before: ${params.notBefore}`;
  }

  return message;
}

/**
 * Parses key fields from an EIP-4361 text message.
 */
export function parseSiweMessage(message: string): Partial<SiweMessageParams> | null {
  try {
    const lines = message.split("\n");
    if (lines.length < 5) return null;

    const domainMatch = lines[0].match(/^([^\s]+) wants you to sign in with your Ethereum account:$/);
    const domain = domainMatch ? domainMatch[1] : undefined;
    const address = lines[1]?.trim();

    let uri: string | undefined;
    let version: string | undefined;
    let chainId: number | undefined;
    let nonce: string | undefined;
    let issuedAt: string | undefined;
    let expirationTime: string | undefined;

    for (const line of lines) {
      if (line.startsWith("URI: ")) uri = line.substring(5).trim();
      if (line.startsWith("Version: ")) version = line.substring(9).trim();
      if (line.startsWith("Chain ID: ")) chainId = parseInt(line.substring(10).trim(), 10);
      if (line.startsWith("Nonce: ")) nonce = line.substring(7).trim();
      if (line.startsWith("Issued At: ")) issuedAt = line.substring(11).trim();
      if (line.startsWith("Expiration Time: ")) expirationTime = line.substring(17).trim();
    }

    if (!domain || !address || !nonce || !issuedAt) {
      return null;
    }

    return {
      domain,
      address,
      uri,
      version,
      chainId,
      nonce,
      issuedAt,
      expirationTime,
    };
  } catch (e) {
    return null;
  }
}

export interface SiweVerificationResult {
  isValid: boolean;
  error?: string;
  address?: string;
  admin?: AdminWalletConfig;
}

/**
 * Validates a signed SIWE challenge against the active nonce store and authorized admin whitelist.
 */
export function verifySiweSignature(
  messageText: string,
  signature: string,
  expectedDomain?: string
): SiweVerificationResult {
  try {
    const parsed = parseSiweMessage(messageText);
    if (!parsed || !parsed.address || !parsed.nonce) {
      return { isValid: false, error: "Invalid or malformed EIP-4361 SIWE message format." };
    }

    // 1. Verify single-use nonce
    const nonceRecord = nonceStore.get(parsed.nonce);
    if (!nonceRecord) {
      return { isValid: false, error: "Nonce not found, expired, or already consumed." };
    }

    const now = Date.now();
    if (nonceRecord.used) {
      return { isValid: false, error: "Replay attack detected: Nonce has already been consumed." };
    }
    if (nonceRecord.expiresAt < now) {
      nonceStore.delete(parsed.nonce);
      return { isValid: false, error: "Authentication challenge expired. Please request a new signature." };
    }

    // 2. Invalidate nonce immediately (single-use guarantee)
    nonceRecord.used = true;
    nonceStore.delete(parsed.nonce);

    // 3. Domain validation
    if (expectedDomain && parsed.domain && parsed.domain.toLowerCase() !== expectedDomain.toLowerCase()) {
      return { isValid: false, error: `Domain mismatch: message specifies ${parsed.domain}, expected ${expectedDomain}.` };
    }

    // 4. Expiration check from message
    if (parsed.expirationTime) {
      const exp = new Date(parsed.expirationTime).getTime();
      if (!isNaN(exp) && exp < now) {
        return { isValid: false, error: "SIWE message timestamp has expired." };
      }
    }

    // 5. Cryptographic signature recovery via ethers
    let recoveredAddress: string;
    try {
      recoveredAddress = verifyMessage(messageText, signature);
    } catch (err: any) {
      return { isValid: false, error: `Cryptographic signature verification failed: ${err.message}` };
    }

    const normalizedRecovered = recoveredAddress.toLowerCase();
    const normalizedClaimed = parsed.address.toLowerCase();

    if (normalizedRecovered !== normalizedClaimed) {
      return {
        isValid: false,
        error: `Signer mismatch: recovered ${normalizedRecovered} does not match message address ${normalizedClaimed}.`
      };
    }

    // 6. Administrator Authorization Whitelist Check
    const adminConfig = AUTHORIZED_ADMIN_WALLETS.find(
      (a) => a.address.toLowerCase() === normalizedRecovered && a.isActive
    );

    if (!adminConfig) {
      return {
        isValid: false,
        error: `Wallet address ${normalizedRecovered} is not authorized for Gorkhacart Administrator access.`,
        address: normalizedRecovered,
      };
    }

    return {
      isValid: true,
      address: getAddress(normalizedRecovered),
      admin: adminConfig,
    };
  } catch (error: any) {
    return {
      isValid: false,
      error: error.message || "Unknown error during SIWE verification.",
    };
  }
}
