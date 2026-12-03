import { randomUUID } from "node:crypto";
import { sanitizeText } from "@/lib/sanitize";
import { readAtomicJsonArray, writeAtomicJsonArray } from "./storage";

export interface AdminAuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  entityType: "product" | "variant" | "offer" | "review" | "warehouse" | "inventory" | "order";
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

const AUDIT_FILE = "admin_audit_logs.json";

export function recordAdminAuditLog(input: Omit<AdminAuditLogEntry, "id" | "timestamp">): AdminAuditLogEntry {
  const existing = readAtomicJsonArray<AdminAuditLogEntry>(AUDIT_FILE);
  const entry: AdminAuditLogEntry = {
    id: `aud-${randomUUID().slice(0, 12)}`,
    timestamp: new Date().toISOString(),
    actorId: sanitizeText(input.actorId) || "admin",
    actorEmail: input.actorEmail ? sanitizeText(input.actorEmail) : undefined,
    action: sanitizeText(input.action) || "update",
    entityType: input.entityType,
    entityId: sanitizeText(input.entityId),
    summary: sanitizeText(input.summary).slice(0, 400),
    metadata: input.metadata,
  };
  writeAtomicJsonArray(AUDIT_FILE, [entry, ...existing].slice(0, 2000));
  return entry;
}

export function getAdminAuditLogs(filter?: {
  entityType?: AdminAuditLogEntry["entityType"];
  entityId?: string;
  limit?: number;
}): AdminAuditLogEntry[] {
  let list = readAtomicJsonArray<AdminAuditLogEntry>(AUDIT_FILE);
  if (filter?.entityType) {
    list = list.filter((e) => e.entityType === filter.entityType);
  }
  if (filter?.entityId) {
    list = list.filter((e) => e.entityId === filter.entityId);
  }
  return list.slice(0, filter?.limit ?? 100);
}
