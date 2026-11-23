import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { resolveDataDir } from "./data-dir";

// ============================================================
// Gorkhacart — Customer Profile, Address & Account Store
// Strictly partitioned by customerId (Supabase Auth user.id)
// ============================================================

export type NepalProvince =
  | "Koshi"
  | "Madhesh"
  | "Bagmati"
  | "Gandaki"
  | "Lumbini"
  | "Karnali"
  | "Sudurpashchim";

export interface CustomerProfile {
  customerId: string;
  email: string;
  fullName: string;
  phone: string;
  preferredLanguage: "ne" | "en";
  memberSince: string;
  updatedAt: string;
}

export interface CustomerAddress {
  id: string;
  customerId: string;
  label: "Home" | "Work" | "Other";
  recipientName: string;
  phone: string;
  province: NepalProvince;
  district: string;
  municipality: string;
  ward: number;
  street: string;
  landmark?: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerReturnRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  itemId: string;
  itemName: string;
  quantity: number;
  reason:
    | "damaged_in_transit"
    | "wrong_item"
    | "defective"
    | "size_not_fitting"
    | "quality_not_as_described"
    | "other";
  customerNotes: string;
  status:
    | "return_requested"
    | "item_received"
    | "inspected"
    | "refund_pending"
    | "refund_completed"
    | "rejected";
  disposition?: "resellable" | "defective_damaged";
  refundAmountNpr: number;
  customerVisibleNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerWishlistItem {
  id: string;
  customerId: string;
  productId: string;
  productTitle: string;
  productPrice: number;
  productImage: string;
  productCategory: string;
  inStock: boolean;
  addedAt: string;
}

// File persistence helpers
function getFilePath(filename: string): string {
  const dataDir = resolveDataDir();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  }
  return path.join(dataDir, filename);
}

function readJsonFile<T>(filename: string): T[] {
  const filePath = getFilePath(filename);
  try {
    if (!fs.existsSync(filePath)) return [];
    const content = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonFile<T>(filename: string, data: T[]): void {
  const filePath = getFilePath(filename);
  const tmpPath = `${filePath}.tmp.${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

// ------------------------------------------------------------
// 1. Customer Profiles
// ------------------------------------------------------------
export function getCustomerProfile(
  customerId: string,
  fallbackName?: string,
  fallbackEmail?: string
): CustomerProfile {
  const profiles = readJsonFile<CustomerProfile>("customer_profiles.json");
  let profile = profiles.find((p) => p.customerId === customerId);

  if (!profile) {
    const now = new Date().toISOString();
    profile = {
      customerId,
      email: fallbackEmail || "",
      fullName: fallbackName || "Valued Shopper",
      phone: "",
      preferredLanguage: "en",
      memberSince: now,
      updatedAt: now,
    };
    profiles.push(profile);
    writeJsonFile("customer_profiles.json", profiles);
  }

  return profile;
}

export function updateCustomerProfile(
  customerId: string,
  updates: Partial<Pick<CustomerProfile, "fullName" | "phone" | "preferredLanguage">>,
  fallbackEmail?: string
): CustomerProfile {
  const profiles = readJsonFile<CustomerProfile>("customer_profiles.json");
  const idx = profiles.findIndex((p) => p.customerId === customerId);
  const now = new Date().toISOString();

  if (idx >= 0) {
    profiles[idx] = {
      ...profiles[idx],
      email: profiles[idx].email || fallbackEmail || "",
      ...(updates.fullName !== undefined ? { fullName: updates.fullName.trim() } : {}),
      ...(updates.phone !== undefined ? { phone: updates.phone.trim() } : {}),
      ...(updates.preferredLanguage !== undefined
        ? { preferredLanguage: updates.preferredLanguage === "ne" ? "ne" : "en" }
        : {}),
      updatedAt: now,
    };
    writeJsonFile("customer_profiles.json", profiles);
    return profiles[idx];
  }

  const newProfile: CustomerProfile = {
    customerId,
    email: fallbackEmail || "",
    fullName: updates.fullName ? updates.fullName.trim() : "Valued Shopper",
    phone: updates.phone ? updates.phone.trim() : "",
    preferredLanguage: updates.preferredLanguage === "ne" ? "ne" : "en",
    memberSince: now,
    updatedAt: now,
  };
  profiles.push(newProfile);
  writeJsonFile("customer_profiles.json", profiles);
  return newProfile;
}

// ------------------------------------------------------------
// 2. Customer Delivery Addresses
// ------------------------------------------------------------
export function getCustomerAddresses(customerId: string): CustomerAddress[] {
  const addresses = readJsonFile<CustomerAddress>("customer_addresses.json");
  return addresses.filter((a) => a.customerId === customerId);
}

export function addCustomerAddress(
  customerId: string,
  data: Omit<CustomerAddress, "id" | "customerId" | "createdAt" | "updatedAt">
): CustomerAddress {
  const addresses = readJsonFile<CustomerAddress>("customer_addresses.json");
  const existingForCustomer = addresses.filter((a) => a.customerId === customerId);
  const now = new Date().toISOString();

  // If this is the customer's first address, make it default automatically
  const isDefault = existingForCustomer.length === 0 || !!data.isDefault;

  // If this address is default, clear isDefault on all other addresses for this customer
  if (isDefault) {
    for (const a of addresses) {
      if (a.customerId === customerId) a.isDefault = false;
    }
  }

  const newAddress: CustomerAddress = {
    id: `addr-${randomUUID().slice(0, 8)}`,
    customerId,
    label: ["Home", "Work", "Other"].includes(data.label) ? data.label : "Home",
    recipientName: data.recipientName.trim(),
    phone: data.phone.trim(),
    province: data.province,
    district: data.district.trim(),
    municipality: data.municipality.trim(),
    ward: Math.max(1, Math.min(35, Number(data.ward) || 1)),
    street: data.street.trim(),
    landmark: data.landmark ? data.landmark.trim() : undefined,
    isDefault,
    createdAt: now,
    updatedAt: now,
  };

  addresses.push(newAddress);
  writeJsonFile("customer_addresses.json", addresses);
  return newAddress;
}

export const createCustomerAddress = addCustomerAddress;

export function updateCustomerAddress(
  customerId: string,
  addressId: string,
  updates: Partial<Omit<CustomerAddress, "id" | "customerId" | "createdAt" | "updatedAt">>
): CustomerAddress | null {
  const addresses = readJsonFile<CustomerAddress>("customer_addresses.json");
  const target = addresses.find((a) => a.id === addressId && a.customerId === customerId);
  if (!target) return null; // Enforces strict IDOR protection

  const now = new Date().toISOString();

  if (updates.isDefault) {
    for (const a of addresses) {
      if (a.customerId === customerId) a.isDefault = false;
    }
  }

  if (updates.label !== undefined) target.label = updates.label;
  if (updates.recipientName !== undefined) target.recipientName = updates.recipientName.trim();
  if (updates.phone !== undefined) target.phone = updates.phone.trim();
  if (updates.province !== undefined) target.province = updates.province;
  if (updates.district !== undefined) target.district = updates.district.trim();
  if (updates.municipality !== undefined) target.municipality = updates.municipality.trim();
  if (updates.ward !== undefined) target.ward = Math.max(1, Math.min(35, Number(updates.ward) || 1));
  if (updates.street !== undefined) target.street = updates.street.trim();
  if (updates.landmark !== undefined) target.landmark = updates.landmark ? updates.landmark.trim() : undefined;
  if (updates.isDefault !== undefined) target.isDefault = !!updates.isDefault;
  target.updatedAt = now;

  // Guarantee that at least one default address exists if customer has addresses
  const customerAddrs = addresses.filter((a) => a.customerId === customerId);
  if (!customerAddrs.some((a) => a.isDefault) && customerAddrs.length > 0) {
    customerAddrs[0].isDefault = true;
  }

  writeJsonFile("customer_addresses.json", addresses);
  return target;
}

export function deleteCustomerAddress(customerId: string, addressId: string): boolean {
  const addresses = readJsonFile<CustomerAddress>("customer_addresses.json");
  const idx = addresses.findIndex((a) => a.id === addressId && a.customerId === customerId);
  if (idx === -1) return false;

  const wasDefault = addresses[idx].isDefault;
  addresses.splice(idx, 1);

  // If deleted was default, assign default to next remaining address for this customer
  if (wasDefault) {
    const remaining = addresses.filter((a) => a.customerId === customerId);
    if (remaining.length > 0) {
      remaining[0].isDefault = true;
    }
  }

  writeJsonFile("customer_addresses.json", addresses);
  return true;
}

export function setDefaultCustomerAddress(customerId: string, addressId: string): boolean {
  const addresses = readJsonFile<CustomerAddress>("customer_addresses.json");
  const target = addresses.find((a) => a.id === addressId && a.customerId === customerId);
  if (!target) return false;

  for (const a of addresses) {
    if (a.customerId === customerId) a.isDefault = a.id === addressId;
  }
  target.updatedAt = new Date().toISOString();
  writeJsonFile("customer_addresses.json", addresses);
  return true;
}

// ------------------------------------------------------------
// 3. Customer Returns & Refunds
// ------------------------------------------------------------
export function getCustomerReturns(customerId: string): CustomerReturnRequest[] {
  const returns = readJsonFile<CustomerReturnRequest>("customer_returns.json");
  return returns.filter((r) => r.customerId === customerId);
}

export function createReturnRequest(
  customerId: string,
  data: {
    orderId: string;
    orderNumber: string;
    itemId: string;
    itemName: string;
    quantity: number;
    reason: CustomerReturnRequest["reason"];
    customerNotes: string;
    refundAmountNpr: number;
  }
): CustomerReturnRequest {
  const returns = readJsonFile<CustomerReturnRequest>("customer_returns.json");
  const now = new Date().toISOString();

  const newReturn: CustomerReturnRequest = {
    id: `RET-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
    orderId: data.orderId,
    orderNumber: data.orderNumber,
    customerId,
    itemId: data.itemId,
    itemName: data.itemName,
    quantity: Math.max(1, data.quantity || 1),
    reason: data.reason,
    customerNotes: (data.customerNotes || "").trim(),
    status: "return_requested",
    refundAmountNpr: data.refundAmountNpr,
    customerVisibleNotes: "Return request submitted. Our Kathmandu hub team will contact you to schedule parcel pickup.",
    createdAt: now,
    updatedAt: now,
  };

  returns.unshift(newReturn);
  writeJsonFile("customer_returns.json", returns);
  return newReturn;
}

// ------------------------------------------------------------
// 4. Customer Wishlist
// ------------------------------------------------------------
export function getCustomerWishlist(customerId: string): CustomerWishlistItem[] {
  const wishlists = readJsonFile<CustomerWishlistItem>("customer_wishlists.json");
  return wishlists.filter((w) => w.customerId === customerId);
}

export function addToCustomerWishlist(
  customerId: string,
  item: Omit<CustomerWishlistItem, "id" | "customerId" | "addedAt">
): CustomerWishlistItem {
  const wishlists = readJsonFile<CustomerWishlistItem>("customer_wishlists.json");
  const existing = wishlists.find(
    (w) => w.customerId === customerId && w.productId === item.productId
  );
  if (existing) return existing;

  const newItem: CustomerWishlistItem = {
    id: `wsh-${randomUUID().slice(0, 8)}`,
    customerId,
    productId: item.productId,
    productTitle: item.productTitle,
    productPrice: item.productPrice,
    productImage: item.productImage,
    productCategory: item.productCategory,
    inStock: item.inStock,
    addedAt: new Date().toISOString(),
  };

  wishlists.unshift(newItem);
  writeJsonFile("customer_wishlists.json", wishlists);
  return newItem;
}

export function removeFromCustomerWishlist(customerId: string, productId: string): boolean {
  const wishlists = readJsonFile<CustomerWishlistItem>("customer_wishlists.json");
  const idx = wishlists.findIndex(
    (w) => w.customerId === customerId && (w.productId === productId || w.id === productId)
  );
  if (idx === -1) return false;
  wishlists.splice(idx, 1);
  writeJsonFile("customer_wishlists.json", wishlists);
  return true;
}

// ------------------------------------------------------------
// 5. Statutory Personal Data Erasure (Nepal Privacy Act 2075)
// Scrubs PII while leaving historical tax invoices in orders intact
// ------------------------------------------------------------
export function eraseCustomerPersonalData(customerId: string): {
  profileScrubbed: boolean;
  addressesDeleted: number;
  wishlistDeleted: number;
} {
  // 1. Scrub customer profile
  const profiles = readJsonFile<CustomerProfile>("customer_profiles.json");
  const pIdx = profiles.findIndex((p) => p.customerId === customerId);
  let profileScrubbed = false;
  if (pIdx !== -1) {
    profiles[pIdx] = {
      customerId,
      email: `erased_${customerId.slice(0, 8)}@erased.gorkhakart.np`,
      fullName: "Anonymized Customer",
      phone: "+977 9800000000",
      preferredLanguage: "en",
      memberSince: profiles[pIdx].memberSince,
      updatedAt: new Date().toISOString(),
    };
    writeJsonFile("customer_profiles.json", profiles);
    profileScrubbed = true;
  }

  // 2. Delete all private saved addresses
  const addresses = readJsonFile<CustomerAddress>("customer_addresses.json");
  const filteredAddresses = addresses.filter((a) => a.customerId !== customerId);
  const addressesDeleted = addresses.length - filteredAddresses.length;
  if (addressesDeleted > 0) {
    writeJsonFile("customer_addresses.json", filteredAddresses);
  }

  // 3. Clear wishlist
  const wishlists = readJsonFile<CustomerWishlistItem>("customer_wishlists.json");
  const filteredWishlists = wishlists.filter((w) => w.customerId !== customerId);
  const wishlistDeleted = wishlists.length - filteredWishlists.length;
  if (wishlistDeleted > 0) {
    writeJsonFile("customer_wishlists.json", filteredWishlists);
  }

  return { profileScrubbed, addressesDeleted, wishlistDeleted };
}
