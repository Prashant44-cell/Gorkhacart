/**
 * Supabase configuration and runtime environment validation.
 *
 * Gorkhacart stores customer authentication (identities, password hashes, email
 * confirmations, password reset tokens) in Supabase Auth, while all store operations
 * (products, local stock, order ledger, statutory VAT records) remain local.
 */

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
  siteUrl: string;
}

/**
 * Normalizes Supabase Project URL by stripping any accidentally appended '/rest/v1' or trailing slashes.
 */
export function sanitizeSupabaseUrl(rawUrl: string): string {
  let url = rawUrl.trim().replace(/\/+$/, "");
  if (url.endsWith("/rest/v1")) {
    url = url.slice(0, -"/rest/v1".length);
  }
  return url.replace(/\/+$/, "");
}

export function isSupabaseConfigured(): boolean {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!rawUrl || !anonKey) return false;
  try {
    const cleanUrl = sanitizeSupabaseUrl(rawUrl);
    const parsed = new URL(cleanUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSiteUrl(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return envUrl.replace(/\/+$/, "");
}

export function getSupabaseConfig(): SupabaseConfig {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!rawUrl || !anonKey) {
    throw new Error(
      "Supabase credentials not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment (.env.local)."
    );
  }

  return {
    url: sanitizeSupabaseUrl(rawUrl),
    anonKey,
    serviceRoleKey: serviceRoleKey || undefined,
    siteUrl: getSiteUrl(),
  };
}
