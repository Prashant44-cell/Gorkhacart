/**
 * Gorkhacart Admin Password Hash Generator
 * 
 * Usage:  node scripts/hash-admin-password.js <new-password>
 * 
 * Generates a scrypt hash in the format  salt:hash  that you
 * paste into  apps/web/.env.local  as ADMIN_PASSWORD_HASH.
 */
const crypto = require("crypto");

const password = process.argv[2];
if (!password) {
  console.error("Usage: node scripts/hash-admin-password.js <new-password>");
  process.exit(1);
}

const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(password, salt, 64).toString("hex");
console.log(`\nADMIN_PASSWORD_HASH=${salt}:${hash}\n`);
console.log("Copy the line above into apps/web/.env.local");
