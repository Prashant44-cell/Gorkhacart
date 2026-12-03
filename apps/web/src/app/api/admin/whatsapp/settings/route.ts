import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { requireSession } from "@/lib/session";
import {
  getAdminWhatsAppSettings,
  getWhatsAppDispatchLog,
  saveAdminWhatsAppSettings,
  toPublicWhatsAppSettings,
  type UpdateWhatsAppSettingsInput,
} from "@/lib/admin-whatsapp-server";

// ============================================================
// GorkhaKart — Admin WhatsApp Notification Settings API
// GET / PUT / POST /api/admin/whatsapp/settings
// ============================================================

export const dynamic = "force-dynamic";

function verifySameOrigin(request: NextRequest): NextResponse | null {
  const originHeader = request.headers.get("origin");
  if (originHeader && originHeader !== request.nextUrl.origin) {
    return NextResponse.json(
      { success: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: 403 }
      );
    }

    const settings = toPublicWhatsAppSettings(getAdminWhatsAppSettings());
    const logs = getWhatsAppDispatchLog(25);

    return NextResponse.json(
      {
        success: true,
        data: settings,
        logs,
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: publicApiError(error, "Failed to load WhatsApp alert settings"),
      },
      { status: 500 }
    );
  }
}

async function handleSaveSettings(request: NextRequest) {
  try {
    const originErr = verifySameOrigin(request);
    if (originErr) return originErr;

    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => null)) as
      | UpdateWhatsAppSettingsInput
      | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const result = saveAdminWhatsAppSettings(body);
    if (result.error || !result.settings) {
      return NextResponse.json(
        { success: false, error: result.error || "Invalid WhatsApp settings." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: toPublicWhatsAppSettings(result.settings),
        logs: getWhatsAppDispatchLog(25),
        message: "Admin WhatsApp alert settings saved.",
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: publicApiError(error, "Failed to save WhatsApp alert settings"),
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  return handleSaveSettings(request);
}

export async function POST(request: NextRequest) {
  return handleSaveSettings(request);
}
