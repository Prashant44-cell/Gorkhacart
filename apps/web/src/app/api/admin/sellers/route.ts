import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { getAllSettlements } from "@gorkhakart/shared";
import { requireAdminSession } from "@/lib/session";

// ============================================================
// Gorkhacart — Admin Seller Management & Settlement Endpoint
// ============================================================

export interface SellerAdminRecord {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  panNumber: string;
  category: string;
  rating: number;
  verified: boolean;
  commissionRate: number; // e.g. 0.08 (8%)
  status: "ACTIVE" | "PENDING_APPROVAL" | "SUSPENDED";
}

let sellersStore: SellerAdminRecord[] = [
  {
    id: "shop-himalayan-gifts",
    name: "Himalayan Handicrafts & Gift Emporium",
    ownerName: "Pasang Sherpa",
    email: "pasang@himalayangifts.np",
    phone: "9841234567",
    city: "Kathmandu (Boudha / Patan)",
    panNumber: "601248931",
    category: "Gifts & Souvenirs",
    rating: 4.9,
    verified: true,
    commissionRate: 0.08,
    status: "ACTIVE",
  },
  {
    id: "shop-ktm-tech",
    name: "Kathmandu Tech Zone",
    ownerName: "Bikash Shrestha",
    email: "bikash@ktmtech.np",
    phone: "9851098765",
    city: "Kathmandu (New Road)",
    panNumber: "302914820",
    category: "Electronic Devices",
    rating: 4.8,
    verified: true,
    commissionRate: 0.08,
    status: "ACTIVE",
  },
  {
    id: "shop-everest-organic",
    name: "Everest Organic Agro Farm",
    ownerName: "Sunita Adhikari",
    email: "sunita@everestorganic.np",
    phone: "9803112233",
    city: "Pokhara / Nuwakot",
    panNumber: "401827461",
    category: "Groceries & Pets",
    rating: 5.0,
    verified: true,
    commissionRate: 0.06, // 6% agro incentive rate
    status: "ACTIVE",
  },
  {
    id: "shop-palpali-dhaka",
    name: "Palpali Traditional Dhaka House",
    ownerName: "Manju Shakya",
    email: "manju@palpalidhaka.np",
    phone: "9867001122",
    city: "Palpa / Lalitpur",
    panNumber: "501928472",
    category: "Women's Fashion",
    rating: 4.9,
    verified: true,
    commissionRate: 0.08,
    status: "ACTIVE",
  },
];

export async function GET(request: NextRequest) {
  if (!requireAdminSession(request)) {
    return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
  }
  const settlements = getAllSettlements();

  return NextResponse.json({
    success: true,
    data: {
      sellers: sellersStore,
      settlements,
    },
  });
}

export async function PATCH(request: NextRequest) {
  try {
    if (!requireAdminSession(request)) {
      return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
    }
    const body = await request.json();
    const { sellerId, action, commissionRate } = body;

    const seller = sellersStore.find((s) => s.id === sellerId);
    if (!seller) {
      return NextResponse.json(
        { success: false, error: "Seller shop not found." },
        { status: 404 }
      );
    }

    if (action === "VERIFY") {
      seller.verified = true;
      seller.status = "ACTIVE";
    } else if (action === "SUSPEND") {
      seller.status = "SUSPENDED";
    } else if (action === "ACTIVATE") {
      seller.status = "ACTIVE";
    }

    if (commissionRate !== undefined) {
      seller.commissionRate = Number(commissionRate);
    }

    return NextResponse.json({
      success: true,
      data: seller,
      message: `Seller ${seller.name} updated successfully.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to update seller") },
      { status: 500 }
    );
  }
}
