import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/session";
import {
  getCustomerAddresses,
  addCustomerAddress,
  updateCustomerAddress,
  deleteCustomerAddress,
  setDefaultCustomerAddress,
  NepalProvince,
} from "@/lib/customer-store";
import { sanitizeText, sanitizePhone } from "@/lib/sanitize";

const VALID_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

export async function GET(request: NextRequest) {
  try {
    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const addresses = getCustomerAddresses(session.id);
    return NextResponse.json({ success: true, addresses }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (err) {
    return NextResponse.json({ error: "Failed to load addresses." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const recipientName = sanitizeText(body.recipientName);
    const phone = sanitizePhone(body.phone);
    const province = body.province as NepalProvince;
    const district = sanitizeText(body.district);
    const municipality = sanitizeText(body.municipality);
    const ward = Number(body.ward);
    const street = sanitizeText(body.street);
    const landmark = sanitizeText(body.landmark);
    const label = ["Home", "Work", "Other"].includes(body.label) ? body.label : "Home";
    const isDefault = !!body.isDefault;

    // Server-side validation
    if (!recipientName || recipientName.length < 2) {
      return NextResponse.json({ error: "Recipient name is required." }, { status: 400 });
    }
    if (!phone || !/^(?:98\d{8}|97\d{8}|01\d{7})$/.test(phone)) {
      return NextResponse.json({ error: "Valid Nepal phone number required (e.g. 98XXXXXXXX)." }, { status: 400 });
    }
    if (!VALID_PROVINCES.includes(province)) {
      return NextResponse.json({ error: "Please select a valid Nepal province." }, { status: 400 });
    }
    if (!district || district.length < 2) {
      return NextResponse.json({ error: "District is required." }, { status: 400 });
    }
    if (!municipality || municipality.length < 2) {
      return NextResponse.json({ error: "Municipality or Rural Municipality is required." }, { status: 400 });
    }
    if (!Number.isSafeInteger(ward) || ward < 1 || ward > 35) {
      return NextResponse.json({ error: "Ward number must be between 1 and 35." }, { status: 400 });
    }
    if (!street || street.length < 2) {
      return NextResponse.json({ error: "Street, tole, or locality is required." }, { status: 400 });
    }

    const newAddress = addCustomerAddress(session.id, {
      label,
      recipientName,
      phone,
      province,
      district,
      municipality,
      ward,
      street,
      landmark: landmark || undefined,
      isDefault,
    });

    return NextResponse.json({ success: true, address: newAddress }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to add delivery address." }, { status: 500 });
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
    const addressId = typeof body.id === "string" ? body.id : "";
    if (!addressId) {
      return NextResponse.json({ error: "Address ID is required." }, { status: 400 });
    }

    // Set default shortcut
    if (body.action === "set_default") {
      const ok = setDefaultCustomerAddress(session.id, addressId);
      if (!ok) return NextResponse.json({ error: "Address not found or unauthorized." }, { status: 404 });
      return NextResponse.json({ success: true, message: "Default address updated." });
    }

    const updates: any = {};
    if (body.recipientName !== undefined) updates.recipientName = sanitizeText(body.recipientName);
    if (body.phone !== undefined) {
      const cleanPhone = sanitizePhone(body.phone);
      if (!/^(?:98\d{8}|97\d{8}|01\d{7})$/.test(cleanPhone)) {
        return NextResponse.json({ error: "Valid Nepal phone number required." }, { status: 400 });
      }
      updates.phone = cleanPhone;
    }
    if (body.province !== undefined) {
      if (!VALID_PROVINCES.includes(body.province)) {
        return NextResponse.json({ error: "Invalid Nepal province." }, { status: 400 });
      }
      updates.province = body.province;
    }
    if (body.district !== undefined) updates.district = sanitizeText(body.district);
    if (body.municipality !== undefined) updates.municipality = sanitizeText(body.municipality);
    if (body.ward !== undefined) updates.ward = Number(body.ward);
    if (body.street !== undefined) updates.street = sanitizeText(body.street);
    if (body.landmark !== undefined) updates.landmark = sanitizeText(body.landmark);
    if (body.label !== undefined && ["Home", "Work", "Other"].includes(body.label)) updates.label = body.label;
    if (body.isDefault !== undefined) updates.isDefault = !!body.isDefault;

    const updated = updateCustomerAddress(session.id, addressId, updates);
    if (!updated) {
      return NextResponse.json({ error: "Address not found or unauthorized." }, { status: 404 });
    }

    return NextResponse.json({ success: true, address: updated });
  } catch (err) {
    return NextResponse.json({ error: "Failed to update address." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const url = new URL(request.url);
    const addressId = url.searchParams.get("id");
    if (!addressId) {
      return NextResponse.json({ error: "Address ID parameter required." }, { status: 400 });
    }

    // Strict IDOR protection: will fail if not owned by session.id
    const ok = deleteCustomerAddress(session.id, addressId);
    if (!ok) {
      return NextResponse.json({ error: "Address not found or unauthorized." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Address deleted successfully." });
  } catch (err) {
    return NextResponse.json({ error: "Failed to delete address." }, { status: 500 });
  }
}
