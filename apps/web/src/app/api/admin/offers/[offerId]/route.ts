import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { deleteAdminOffer, updateAdminOffer } from "@/lib/product-system/offers";
import { PersistenceError } from "@/lib/product-system/storage";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";

function denyNonAdmin(request: NextRequest) {
  return NextResponse.json(
    { success: false, error: "Administrator authorization is required." },
    { status: getCustomerSession(request) ? 403 : 401 }
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ offerId: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { offerId } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const res = updateAdminOffer(offerId, body, session.id);
    if (!res.success) {
      return NextResponse.json(
        { success: false, error: res.error },
        { status: res.error === "Offer not found." ? 404 : 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Offer updated.",
      data: res.offer,
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to update offer") },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ offerId: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { offerId } = await params;
    const res = deleteAdminOffer(offerId, session.id);
    if (!res.success) {
      return NextResponse.json({ success: false, error: res.error }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Offer deleted.",
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to delete offer") },
      { status: 500 }
    );
  }
}
