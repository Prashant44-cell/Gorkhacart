import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { resolveDataDir } from "@/lib/data-dir";
import { requireSession, revokeSession } from "@/lib/session";
import prisma from "@/lib/db";
import { eraseCustomerPersonalData } from "@/lib/customer-store";
import { getSupabaseConfig, sanitizeSupabaseUrl } from "@/lib/supabase/config";
import { createClient } from "@supabase/supabase-js";

function getDataDir() {
  return resolveDataDir();
}

function getDeletionLogFile() {
  return path.join(getDataDir(), "account_deletions.json");
}

function ensureDirectory() {
  const dataDir = getDataDir();
  const logFile = getDeletionLogFile();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(logFile)) {
    fs.writeFileSync(logFile, JSON.stringify([], null, 2), "utf-8");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (req.headers.get("origin") !== req.nextUrl.origin) {
      return NextResponse.json({ success: false, error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireSession(req, ["customer", "admin"]);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Authentication required to request account deletion." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { email, password, reason } = body;
    const targetEmail = (email || session.email).trim().toLowerCase();

    // IDOR check: Non-admin users can only delete their own account
    if (session.role !== "admin" && targetEmail !== session.email.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: You can only delete your own account." },
        { status: 403 }
      );
    }

    // Verify current password for customer accounts before scheduling deletion
    if (session.role === "customer") {
      if (!password || typeof password !== "string") {
        return NextResponse.json(
          { success: false, error: "Current password is required to confirm account deletion." },
          { status: 400 }
        );
      }

      let passwordVerified = false;

      // Check Supabase Auth if configured
      try {
        const supabaseConfig = getSupabaseConfig();
        if (supabaseConfig) {
          const supabase = createClient(
            sanitizeSupabaseUrl(supabaseConfig.url),
            supabaseConfig.anonKey
          );
          const { data: authData, error: signInErr } = await supabase.auth.signInWithPassword({
            email: targetEmail,
            password,
          });
          if (!signInErr && authData?.user) {
            passwordVerified = true;
          }
        }
      } catch {
        // Fall through to database check
      }

      // Check local PostgreSQL user if not yet verified
      if (!passwordVerified) {
        try {
          const user = await prisma.user.findUnique({ where: { email: targetEmail } });
          if (user && user.passwordHash) {
            const isMatch = await bcrypt.compare(password, user.passwordHash);
            if (isMatch) {
              passwordVerified = true;
              await prisma.user.update({
                where: { id: user.id },
                data: { isActive: false },
              });
            }
          }
        } catch {
          // Prisma might be offline or using file-based storage
        }
      }

      if (!passwordVerified) {
        return NextResponse.json(
          { success: false, error: "Invalid password. Account deletion denied." },
          { status: 401 }
        );
      }

      // Scrub personal data in customer store (Nepal Privacy Act 2075)
      eraseCustomerPersonalData(session.id);
    } else if (session.role === "admin") {
      // Administrative deactivation
      try {
        const user = await prisma.user.findUnique({ where: { email: targetEmail } });
        if (user) {
          await prisma.user.update({
            where: { id: user.id },
            data: { isActive: false },
          });
        }
      } catch {}
    }

    ensureDirectory();
    const logFile = getDeletionLogFile();
    let logs: any[] = [];
    try {
      logs = JSON.parse(fs.readFileSync(logFile, "utf-8") || "[]");
    } catch {
      logs = [];
    }

    const newEntry = {
      requestId: `DEL-${Date.now()}`,
      userId: session.id || "user_anonymous",
      email: targetEmail,
      reason: typeof reason === "string" ? reason.trim().slice(0, 500) : "User requested account and data erasure",
      requestedAt: new Date().toISOString(),
      statutoryCompliance: "Nepal Privacy Act 2075 & Nepal Value Added Tax Act 2052 (Section 16 - statutory 6-year retention for order tax invoices)",
      status: "PENDING_REVIEW",
      accountDeactivated: true,
    };

    logs.push(newEntry);
    fs.writeFileSync(logFile, JSON.stringify(logs, null, 2), "utf-8");

    // Revoke active session on server immediately
    revokeSession(req);

    const response = NextResponse.json({
      success: true,
      message: "Account deactivated and deletion request recorded. Statutory order tax records will be retained for 6 years pursuant to Nepal VAT Act 2052.",
      requestId: newEntry.requestId,
    });

    // Clear session cookies
    response.cookies.delete("gk_customer_session");
    response.cookies.delete("gk_admin_session");
    response.cookies.delete("gk_session");
    response.cookies.delete("token");
    response.cookies.delete("auth-token");
    response.cookies.delete("admin_session");

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to process data deletion request") },
      { status: 500 }
    );
  }
}
