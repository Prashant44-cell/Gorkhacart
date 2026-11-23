import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { resolveDataDir } from "@/lib/data-dir";
import { requireAdminSession, seal, unseal } from "@/lib/session";

type Partner = {
  id: string;
  type: "individual" | "company";
  name: string;
  contactName: string;
  phone: string;
  email: string;
  emergencyPhone: string;
  address: string;
  serviceAreas: string;
  vehicleType: "bicycle" | "motorcycle" | "car" | "van" | "truck" | "on-foot" | "other";
  vehicleRegistration: string;
  licenseReference: string;
  insuranceReference: string;
  identityReference: string;
  taxReference: string;
  payoutReference: string;
  deliveryCategories: string[];
  availability: string;
  notes: string;
  status: "pending" | "active" | "suspended";
  createdAt: string;
  updatedAt: string;
};

const categories = ["standard", "same-day", "express", "bulky", "fragile", "cold-chain", "returns"];
const vehicles = ["bicycle", "motorcycle", "car", "van", "truck", "on-foot", "other"];
const statuses = ["pending", "active", "suspended"];
const file = () => path.join(resolveDataDir(), "delivery-partners.enc");
const text = (value: unknown, length: number) => typeof value === "string" ? value.trim().slice(0, length) : "";

function readPartners(): Partner[] {
  const location = file();
  if (!existsSync(/* turbopackIgnore: true */ location)) return [];
  const records = unseal(readFileSync(/* turbopackIgnore: true */ location, "utf8"));
  if (!Array.isArray(records)) throw new Error("Invalid partner records");
  return records as Partner[];
}

function savePartners(records: Partner[]) {
  const location = file();
  mkdirSync(path.dirname(location), { recursive: true, mode: 0o700 });
  const temporary = location + ".tmp";
  writeFileSync(temporary, seal(records), { mode: 0o600 });
  renameSync(temporary, location);
}

function validate(input: Record<string, unknown>) {
  const name = text(input.name, 120);
  const contactName = text(input.contactName, 120);
  const phone = text(input.phone, 30);
  const serviceAreas = text(input.serviceAreas, 500);
  const address = text(input.address, 300);
  const deliveryCategories = Array.isArray(input.deliveryCategories)
    ? input.deliveryCategories.filter((item): item is string => typeof item === "string" && categories.includes(item))
    : [];
  if (!name || !contactName || !/^\+?[0-9][0-9 ()-]{6,29}$/.test(phone) || !serviceAreas || !address ||
      !["individual", "company"].includes(String(input.type)) || !vehicles.includes(String(input.vehicleType)) ||
      deliveryCategories.length === 0 || !statuses.includes(String(input.status))) return null;
  const email = text(input.email, 254);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return {
    type: input.type as Partner["type"], name, contactName, phone, email,
    emergencyPhone: text(input.emergencyPhone, 30), address, serviceAreas,
    vehicleType: input.vehicleType as Partner["vehicleType"],
    vehicleRegistration: text(input.vehicleRegistration, 80),
    licenseReference: text(input.licenseReference, 100),
    insuranceReference: text(input.insuranceReference, 100),
    identityReference: text(input.identityReference, 100),
    taxReference: text(input.taxReference, 100),
    payoutReference: text(input.payoutReference, 100),
    deliveryCategories: [...new Set(deliveryCategories)],
    availability: text(input.availability, 200),
    notes: text(input.notes, 1000),
    status: input.status as Partner["status"],
  };
}

export function GET(request: NextRequest) {
  if (!requireAdminSession(request)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  try { return NextResponse.json({ data: readPartners() }, { headers: { "Cache-Control": "no-store, private" } }); }
  catch { return NextResponse.json({ error: "Partner records are unavailable." }, { status: 503 }); }
}

export async function POST(request: NextRequest) {
  if (!requireAdminSession(request)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const input = validate(body);
  if (!input) return NextResponse.json({ error: "Complete the required partner details, coverage, and delivery category." }, { status: 400 });
  try {
    const records = readPartners();
    const now = new Date().toISOString();
    const partner: Partner = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
    savePartners([partner, ...records]);
    return NextResponse.json({ data: partner }, { status: 201, headers: { "Cache-Control": "no-store, private" } });
  } catch { return NextResponse.json({ error: "Partner record could not be saved." }, { status: 503 }); }
}

export async function PATCH(request: NextRequest) {
  if (!requireAdminSession(request)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const input = validate(body);
  if (!input || typeof body.id !== "string") return NextResponse.json({ error: "Invalid partner details." }, { status: 400 });
  try {
    const records = readPartners();
    const index = records.findIndex(record => record.id === body.id);
    if (index < 0) return NextResponse.json({ error: "Partner not found." }, { status: 404 });
    const partner = { ...records[index], ...input, updatedAt: new Date().toISOString() };
    records[index] = partner;
    savePartners(records);
    return NextResponse.json({ data: partner }, { headers: { "Cache-Control": "no-store, private" } });
  } catch { return NextResponse.json({ error: "Partner record could not be updated." }, { status: 503 }); }
}
