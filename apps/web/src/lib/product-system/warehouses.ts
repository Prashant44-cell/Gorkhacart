import { randomUUID } from "node:crypto";
import type { WarehouseRecord } from "@gorkhakart/shared";
import { sanitizeText } from "@/lib/sanitize";
import { readAtomicJsonArray, writeAtomicJsonArray } from "./storage";
import { recordAdminAuditLog } from "./audit";

const WAREHOUSES_FILE = "warehouses.json";
const VARIANT_INVENTORY_FILE = "variant_inventory.json";
const VARIANT_MOVEMENTS_FILE = "variant_inventory_movements.json";

export interface VariantWarehouseRecord {
  id: string;
  variantId: string;
  sku: string;
  warehouseId: string;
  availableQuantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  updatedAt: string;
}

export interface PersistentInventoryMovement {
  id: string;
  variantId: string;
  sku: string;
  warehouseId: string;
  movementType:
    | "INITIAL_STOCK"
    | "RESTOCK"
    | "STOCK_RESERVATION"
    | "SALE_FULFILLED"
    | "ORDER_CANCELLED"
    | "DAMAGED"
    | "MANUAL_ADJUSTMENT";
  quantity: number;
  referenceType: "PRODUCT" | "VARIANT" | "ORDER" | "ADMIN";
  referenceId: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

function buildDefaultWarehouse(): WarehouseRecord {
  const now = new Date().toISOString();
  return {
    id: "wh-ktm-central",
    code: "WH-KTM-01",
    name: "Kathmandu Central Fulfillment Warehouse",
    district: "Kathmandu",
    province: "Bagmati",
    address: "New Baneshwor Dispatch Complex, Kathmandu",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}

export function listWarehouses(includeInactive = false): WarehouseRecord[] {
  let list = readAtomicJsonArray<WarehouseRecord>(WAREHOUSES_FILE);
  if (list.length === 0) {
    list = [buildDefaultWarehouse()];
    writeAtomicJsonArray(WAREHOUSES_FILE, list);
  }
  return includeInactive ? list : list.filter((w) => w.isActive);
}

export function saveWarehouse(
  raw: {
    id?: string;
    code: string;
    name: string;
    district: string;
    province: string;
    address: string;
    isActive?: boolean;
  },
  actorId: string
): { success: boolean; warehouse?: WarehouseRecord; error?: string } {
  const code = sanitizeText(raw.code).toUpperCase().replace(/[^A-Z0-9\-_]/g, "");
  const name = sanitizeText(raw.name);
  const district = sanitizeText(raw.district);
  const province = sanitizeText(raw.province);
  const address = sanitizeText(raw.address);

  if (!code || !name || !district || !province || !address) {
    return { success: false, error: "Warehouse code, name, province, district, and address are required." };
  }

  const list = listWarehouses(true);
  const dupCode = list.find((w) => w.code === code && w.id !== raw.id);
  if (dupCode) {
    return { success: false, error: `Warehouse code '${code}' already exists.` };
  }

  const now = new Date().toISOString();
  const existingIdx = raw.id ? list.findIndex((w) => w.id === raw.id) : -1;
  let saved: WarehouseRecord;

  if (existingIdx >= 0) {
    saved = {
      ...list[existingIdx],
      code,
      name,
      district,
      province,
      address,
      isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : list[existingIdx].isActive,
      updatedAt: now,
    };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: `wh-${randomUUID().slice(0, 8)}`,
      code,
      name,
      district,
      province,
      address,
      isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
      createdAt: now,
      updatedAt: now,
    };
    list.push(saved);
  }

  writeAtomicJsonArray(WAREHOUSES_FILE, list);
  recordAdminAuditLog({
    actorId,
    action: existingIdx >= 0 ? "update_warehouse" : "create_warehouse",
    entityType: "warehouse",
    entityId: saved.id,
    summary: `${saved.code}: ${saved.name} (${saved.district})`,
  });
  return { success: true, warehouse: saved };
}

export function getVariantInventoryRecords(variantIdOrSku?: string): VariantWarehouseRecord[] {
  const all = readAtomicJsonArray<VariantWarehouseRecord>(VARIANT_INVENTORY_FILE);
  if (!variantIdOrSku) return all;
  const term = variantIdOrSku.trim().toLowerCase();
  return all.filter((r) => r.variantId.toLowerCase() === term || r.sku.toLowerCase() === term);
}

export function getVariantMovements(variantIdOrSku?: string): PersistentInventoryMovement[] {
  const all = readAtomicJsonArray<PersistentInventoryMovement>(VARIANT_MOVEMENTS_FILE);
  if (!variantIdOrSku) return all;
  const term = variantIdOrSku.trim().toLowerCase();
  return all.filter((m) => m.variantId.toLowerCase() === term || m.sku.toLowerCase() === term);
}

export function appendInventoryMovement(
  entry: Omit<PersistentInventoryMovement, "id" | "createdAt">
): PersistentInventoryMovement {
  const list = readAtomicJsonArray<PersistentInventoryMovement>(VARIANT_MOVEMENTS_FILE);
  const rec: PersistentInventoryMovement = {
    id: `inv-mvt-${randomUUID().slice(0, 10)}`,
    ...entry,
    createdAt: new Date().toISOString(),
  };
  writeAtomicJsonArray(VARIANT_MOVEMENTS_FILE, [rec, ...list].slice(0, 5000));
  return rec;
}

export function upsertVariantWarehouseStock(params: {
  variantId: string;
  sku: string;
  warehouseId?: string;
  availableQuantity: number;
  damagedQuantity?: number;
  reason: string;
  actorId: string;
}): { success: boolean; record?: VariantWarehouseRecord; error?: string } {
  if (!Number.isSafeInteger(params.availableQuantity) || params.availableQuantity < 0) {
    return { success: false, error: "availableQuantity must be a non-negative integer." };
  }
  const damaged = params.damagedQuantity ?? 0;
  if (!Number.isSafeInteger(damaged) || damaged < 0) {
    return { success: false, error: "damagedQuantity must be a non-negative integer." };
  }

  const warehouses = listWarehouses(true);
  const warehouse = warehouses.find((w) => w.id === params.warehouseId) || warehouses[0];
  if (!warehouse) {
    return { success: false, error: "Target warehouse not found." };
  }

  const records = readAtomicJsonArray<VariantWarehouseRecord>(VARIANT_INVENTORY_FILE);
  const idx = records.findIndex(
    (r) =>
      (r.variantId === params.variantId || r.sku.toUpperCase() === params.sku.toUpperCase()) &&
      r.warehouseId === warehouse.id
  );

  const now = new Date().toISOString();
  const prevQty = idx >= 0 ? records[idx].availableQuantity : 0;
  let saved: VariantWarehouseRecord;

  if (idx >= 0) {
    saved = {
      ...records[idx],
      sku: params.sku.toUpperCase(),
      availableQuantity: params.availableQuantity,
      damagedQuantity: params.damagedQuantity !== undefined ? damaged : records[idx].damagedQuantity,
      updatedAt: now,
    };
    records[idx] = saved;
  } else {
    saved = {
      id: `inv-${randomUUID().slice(0, 10)}`,
      variantId: params.variantId,
      sku: params.sku.toUpperCase(),
      warehouseId: warehouse.id,
      availableQuantity: params.availableQuantity,
      reservedQuantity: 0,
      damagedQuantity: damaged,
      updatedAt: now,
    };
    records.push(saved);
  }

  writeAtomicJsonArray(VARIANT_INVENTORY_FILE, records);

  const delta = params.availableQuantity - prevQty;
  appendInventoryMovement({
    variantId: saved.variantId,
    sku: saved.sku,
    warehouseId: warehouse.id,
    movementType: idx === -1 ? "INITIAL_STOCK" : delta >= 0 ? "RESTOCK" : "MANUAL_ADJUSTMENT",
    quantity: delta,
    referenceType: idx === -1 ? "VARIANT" : "ADMIN",
    referenceId: saved.variantId,
    reason: sanitizeText(params.reason) || "Admin stock update",
    createdBy: params.actorId,
  });

  return { success: true, record: saved };
}

export function reserveVariantWarehouseStock(params: {
  variantId?: string;
  sku: string;
  quantity: number;
  orderNumber: string;
  actorId: string;
}): boolean {
  if (!Number.isSafeInteger(params.quantity) || params.quantity <= 0) return false;
  const records = readAtomicJsonArray<VariantWarehouseRecord>(VARIANT_INVENTORY_FILE);
  const skuUpper = params.sku.trim().toUpperCase();
  const matchingIndices = records
    .map((r, i) => ({ r, i }))
    .filter(
      ({ r }) =>
        (params.variantId && r.variantId === params.variantId) || r.sku.toUpperCase() === skuUpper
    );

  if (matchingIndices.length === 0) return true; // Tracked on product record if no explicit warehouse split

  const totalAvail = matchingIndices.reduce((sum, { r }) => sum + r.availableQuantity, 0);
  if (totalAvail < params.quantity) return false;

  let remaining = params.quantity;
  const now = new Date().toISOString();
  for (const { r, i } of matchingIndices) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, r.availableQuantity);
    if (take > 0) {
      records[i] = {
        ...r,
        availableQuantity: r.availableQuantity - take,
        reservedQuantity: r.reservedQuantity + take,
        updatedAt: now,
      };
      appendInventoryMovement({
        variantId: r.variantId,
        sku: r.sku,
        warehouseId: r.warehouseId,
        movementType: "STOCK_RESERVATION",
        quantity: -take,
        referenceType: "ORDER",
        referenceId: params.orderNumber,
        reason: `Reserved for order ${params.orderNumber}`,
        createdBy: params.actorId,
      });
      remaining -= take;
    }
  }
  writeAtomicJsonArray(VARIANT_INVENTORY_FILE, records);
  return true;
}

export function releaseVariantWarehouseStock(params: {
  variantId?: string;
  sku: string;
  quantity: number;
  orderNumber: string;
  actorId: string;
  reason?: string;
}): void {
  if (!Number.isSafeInteger(params.quantity) || params.quantity <= 0) return;
  const records = readAtomicJsonArray<VariantWarehouseRecord>(VARIANT_INVENTORY_FILE);
  const skuUpper = params.sku.trim().toUpperCase();
  const idx = records.findIndex(
    (r) => (params.variantId && r.variantId === params.variantId) || r.sku.toUpperCase() === skuUpper
  );
  if (idx === -1) return;

  records[idx] = {
    ...records[idx],
    availableQuantity: records[idx].availableQuantity + params.quantity,
    reservedQuantity: Math.max(0, records[idx].reservedQuantity - params.quantity),
    updatedAt: new Date().toISOString(),
  };
  writeAtomicJsonArray(VARIANT_INVENTORY_FILE, records);
  appendInventoryMovement({
    variantId: records[idx].variantId,
    sku: records[idx].sku,
    warehouseId: records[idx].warehouseId,
    movementType: "ORDER_CANCELLED",
    quantity: params.quantity,
    referenceType: "ORDER",
    referenceId: params.orderNumber,
    reason: sanitizeText(params.reason) || `Released reservation for ${params.orderNumber}`,
    createdBy: params.actorId,
  });
}

export function commitVariantWarehouseStock(params: {
  variantId?: string;
  sku: string;
  quantity: number;
  orderNumber: string;
  actorId: string;
}): void {
  if (!Number.isSafeInteger(params.quantity) || params.quantity <= 0) return;
  const records = readAtomicJsonArray<VariantWarehouseRecord>(VARIANT_INVENTORY_FILE);
  const skuUpper = params.sku.trim().toUpperCase();
  const idx = records.findIndex(
    (r) => (params.variantId && r.variantId === params.variantId) || r.sku.toUpperCase() === skuUpper
  );
  if (idx === -1) return;

  records[idx] = {
    ...records[idx],
    reservedQuantity: Math.max(0, records[idx].reservedQuantity - params.quantity),
    updatedAt: new Date().toISOString(),
  };
  writeAtomicJsonArray(VARIANT_INVENTORY_FILE, records);
  appendInventoryMovement({
    variantId: records[idx].variantId,
    sku: records[idx].sku,
    warehouseId: records[idx].warehouseId,
    movementType: "SALE_FULFILLED",
    quantity: -params.quantity,
    referenceType: "ORDER",
    referenceId: params.orderNumber,
    reason: `Sale fulfilled for order ${params.orderNumber}`,
    createdBy: params.actorId,
  });
}
