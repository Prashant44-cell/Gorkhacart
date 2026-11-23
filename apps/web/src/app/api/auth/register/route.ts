import { NextRequest } from "next/server";
import { customerAuth } from "@/lib/customer-auth";

export function POST(request: NextRequest) {
  return customerAuth(request, "signup");
}
