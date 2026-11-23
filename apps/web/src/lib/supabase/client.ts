import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

/**
 * Creates a browser-side Supabase client for client components.
 * Returns null if Supabase credentials are not configured.
 */
export function createClient() {
  if (!isSupabaseConfigured()) {
    console.warn("[Supabase] Browser client requested but Supabase credentials are not configured.");
    return null;
  }
  const { url, anonKey } = getSupabaseConfig();
  return createBrowserClient(url, anonKey);
}
