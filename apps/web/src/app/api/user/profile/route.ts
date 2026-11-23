import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/session";
import { getCustomerProfile, updateCustomerProfile } from "@/lib/customer-store";
import { sanitizeText, sanitizePhone } from "@/lib/sanitize";

export async function GET(request: NextRequest) {
  try {
    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const profile = getCustomerProfile(session.id, session.name, session.email);
    return NextResponse.json({ success: true, profile }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (err) {
    return NextResponse.json({ error: "Unable to load customer profile." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));

    // Strict Field Allowlist: ONLY permitted fields are accepted
    // Any attempt to submit id, customerId, email, role, isAdmin, status, etc. is ignored
    const updates: { fullName?: string; phone?: string; preferredLanguage?: "ne" | "en" } = {};

    if (body.fullName !== undefined) {
      const cleanName = sanitizeText(body.fullName);
      if (!cleanName || cleanName.length < 2 || cleanName.length > 100) {
        return NextResponse.json({ error: "Full name must be between 2 and 100 characters." }, { status: 400 });
      }
      updates.fullName = cleanName;
    }

    if (body.phone !== undefined) {
      const cleanPhone = sanitizePhone(body.phone);
      if (cleanPhone && cleanPhone.length > 0) {
        // Nepal phone validation: 10 digits starting with 98/97, or landline starting with 01
        // Allow optional +977 or 977 country code prefix
        const normalized = cleanPhone.replace(/^\+?977/, "");
        if (!/^(?:98\d{8}|97\d{8}|01\d{7})$/.test(normalized)) {
          return NextResponse.json(
            { error: "Please provide a valid Nepal phone number (e.g. +977 98XXXXXXXX)." },
            { status: 400 }
          );
        }
      }
      updates.phone = cleanPhone;
    }

    if (body.preferredLanguage !== undefined) {
      updates.preferredLanguage = body.preferredLanguage === "ne" ? "ne" : "en";
    }

    const updatedProfile = updateCustomerProfile(session.id, updates, session.email);
    return NextResponse.json({ success: true, profile: updatedProfile }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (err) {
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}

export const PATCH = PUT;
