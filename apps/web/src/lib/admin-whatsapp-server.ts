import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { randomUUID } from "node:crypto";
import { resolveDataDir } from "@/lib/data-dir";
import { sanitizePhone, sanitizeText } from "@/lib/sanitize";
import {
  buildWhatsAppWebUrl,
  extractOrderSummaryForWhatsApp,
  formatOrderWhatsAppMessage,
  formatWhatsAppDisplayNumber,
  normalizeWhatsAppNumber,
  type WhatsAppOrderLike,
} from "@/lib/whatsapp-message";

// ============================================================
// GorkhaKart — Admin WhatsApp Settings, Security & Dispatcher
// Server-only persistence & external WhatsApp API delivery
// ============================================================

export type WhatsAppNotificationProvider =
  | "manual_wa_me"
  | "meta_cloud_api"
  | "twilio_whatsapp"
  | "webhook";

export interface AdminWhatsAppSettings {
  enabled: boolean;
  provider: WhatsAppNotificationProvider;
  whatsappNumber: string;
  autoSendOnNewOrder: boolean;
  autoSendOnTransition: boolean;
  autoOpenWaMeOnTransition: boolean;
  includeBreakdown: boolean;
  metaPhoneNumberId: string;
  metaAccessToken: string;
  metaTemplateName: string;
  metaTemplateLang: string;
  twilioAccountSid: string;
  twilioAuthToken: string;
  twilioFromNumber: string;
  webhookUrl: string;
  webhookSecret: string;
  updatedAt: string;
}

export interface PublicAdminWhatsAppSettings {
  enabled: boolean;
  provider: WhatsAppNotificationProvider;
  whatsappNumber: string;
  formattedNumber: string;
  autoSendOnNewOrder: boolean;
  autoSendOnTransition: boolean;
  autoOpenWaMeOnTransition: boolean;
  includeBreakdown: boolean;
  metaPhoneNumberId: string;
  hasMetaAccessToken: boolean;
  metaTemplateName: string;
  metaTemplateLang: string;
  twilioAccountSid: string;
  hasTwilioAuthToken: boolean;
  twilioFromNumber: string;
  webhookUrl: string;
  hasWebhookSecret: boolean;
  updatedAt: string;
}

export interface WhatsAppDispatchLogEntry {
  id: string;
  orderId: string;
  orderNumber: string;
  dedupeKey?: string;
  eventType: string;
  eventLabel: string;
  provider: WhatsAppNotificationProvider;
  recipientNumber: string;
  status: "sent" | "manual_ready" | "failed" | "skipped";
  error?: string;
  messagePreview: string;
  waMeUrl: string;
  createdAt: string;
}

export interface WhatsAppDispatchResult {
  attempted: boolean;
  dispatched: boolean;
  deduped?: boolean;
  mode: WhatsAppNotificationProvider;
  whatsappNumber: string;
  formattedNumber: string;
  messageText: string;
  waMeUrl: string;
  error?: string;
  logEntry?: WhatsAppDispatchLogEntry;
}

const VALID_PROVIDERS: ReadonlySet<WhatsAppNotificationProvider> = new Set([
  "manual_wa_me",
  "meta_cloud_api",
  "twilio_whatsapp",
  "webhook",
]);

export const DEFAULT_ADMIN_WHATSAPP_NUMBER = "9779828303038";

const settingsFile = () => path.join(resolveDataDir(), "admin-whatsapp-settings.json");
const logFile = () => path.join(resolveDataDir(), "admin-whatsapp-log.json");

function defaultSettings(): AdminWhatsAppSettings {
  const envNumber =
    normalizeWhatsAppNumber(process.env.ADMIN_WHATSAPP_NUMBER || "") ||
    DEFAULT_ADMIN_WHATSAPP_NUMBER;
  const metaPhoneNumberId = sanitizeText(
    process.env.META_WHATSAPP_PHONE_NUMBER_ID || ""
  );
  const metaAccessToken = (process.env.META_WHATSAPP_ACCESS_TOKEN || "").trim();
  const twilioAccountSid = sanitizeText(process.env.TWILIO_ACCOUNT_SID || "");
  const twilioAuthToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const twilioFromNumber = sanitizePhone(process.env.TWILIO_WHATSAPP_FROM || "");
  const envWebhookCheck = validatePublicWebhookUrl(
    process.env.WHATSAPP_WEBHOOK_URL || ""
  );
  const webhookUrl =
    envWebhookCheck.valid && envWebhookCheck.normalized
      ? envWebhookCheck.normalized
      : "";
  const webhookSecret = (process.env.WHATSAPP_WEBHOOK_SECRET || "").trim();

  let provider: WhatsAppNotificationProvider = "manual_wa_me";
  if (metaPhoneNumberId && metaAccessToken) {
    provider = "meta_cloud_api";
  } else if (twilioAccountSid && twilioAuthToken && twilioFromNumber) {
    provider = "twilio_whatsapp";
  } else if (webhookUrl) {
    provider = "webhook";
  }

  return {
    enabled: Boolean(envNumber),
    provider,
    whatsappNumber: envNumber,
    autoSendOnNewOrder: true,
    autoSendOnTransition: true,
    autoOpenWaMeOnTransition: false,
    includeBreakdown: true,
    metaPhoneNumberId,
    metaAccessToken,
    metaTemplateName: sanitizeText(process.env.META_WHATSAPP_TEMPLATE_NAME || ""),
    metaTemplateLang: sanitizeText(process.env.META_WHATSAPP_TEMPLATE_LANG || "en") || "en",
    twilioAccountSid,
    twilioAuthToken,
    twilioFromNumber,
    webhookUrl,
    webhookSecret,
    updatedAt: new Date(0).toISOString(),
  };
}

function writeJsonAtomic(filePath: string, payload: unknown) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

export function getAdminWhatsAppSettings(): AdminWhatsAppSettings {
  const defaults = defaultSettings();
  const file = settingsFile();
  if (!fs.existsSync(file)) return defaults;

  try {
    const raw = fs.readFileSync(file, "utf8");
    if (!raw.trim()) return defaults;
    const parsed = JSON.parse(raw) as Partial<AdminWhatsAppSettings>;
    const provider =
      parsed.provider && VALID_PROVIDERS.has(parsed.provider)
        ? parsed.provider
        : defaults.provider;

    return {
      ...defaults,
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : defaults.enabled,
      provider,
      whatsappNumber: normalizeWhatsAppNumber(parsed.whatsappNumber || defaults.whatsappNumber),
      autoSendOnNewOrder:
        typeof parsed.autoSendOnNewOrder === "boolean"
          ? parsed.autoSendOnNewOrder
          : defaults.autoSendOnNewOrder,
      autoSendOnTransition:
        typeof parsed.autoSendOnTransition === "boolean"
          ? parsed.autoSendOnTransition
          : defaults.autoSendOnTransition,
      autoOpenWaMeOnTransition:
        typeof parsed.autoOpenWaMeOnTransition === "boolean"
          ? parsed.autoOpenWaMeOnTransition
          : defaults.autoOpenWaMeOnTransition,
      includeBreakdown:
        typeof parsed.includeBreakdown === "boolean"
          ? parsed.includeBreakdown
          : defaults.includeBreakdown,
      metaPhoneNumberId: sanitizeText(parsed.metaPhoneNumberId || "") || defaults.metaPhoneNumberId,
      metaAccessToken:
        typeof parsed.metaAccessToken === "string" && parsed.metaAccessToken.trim()
          ? parsed.metaAccessToken.trim()
          : defaults.metaAccessToken,
      metaTemplateName: sanitizeText(parsed.metaTemplateName || "") || defaults.metaTemplateName,
      metaTemplateLang: sanitizeText(parsed.metaTemplateLang || defaults.metaTemplateLang || "en") || "en",
      twilioAccountSid: sanitizeText(parsed.twilioAccountSid || "") || defaults.twilioAccountSid,
      twilioAuthToken:
        typeof parsed.twilioAuthToken === "string" && parsed.twilioAuthToken.trim()
          ? parsed.twilioAuthToken.trim()
          : defaults.twilioAuthToken,
      twilioFromNumber: sanitizePhone(parsed.twilioFromNumber || "") || defaults.twilioFromNumber,
      webhookUrl:
        typeof parsed.webhookUrl === "string" && parsed.webhookUrl.trim()
          ? parsed.webhookUrl.trim()
          : defaults.webhookUrl,
      webhookSecret:
        typeof parsed.webhookSecret === "string" && parsed.webhookSecret.trim()
          ? parsed.webhookSecret.trim()
          : defaults.webhookSecret,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return defaults;
  }
}

export function toPublicWhatsAppSettings(
  settings: AdminWhatsAppSettings
): PublicAdminWhatsAppSettings {
  return {
    enabled: settings.enabled,
    provider: settings.provider,
    whatsappNumber: settings.whatsappNumber,
    formattedNumber: formatWhatsAppDisplayNumber(settings.whatsappNumber),
    autoSendOnNewOrder: settings.autoSendOnNewOrder,
    autoSendOnTransition: settings.autoSendOnTransition,
    autoOpenWaMeOnTransition: settings.autoOpenWaMeOnTransition,
    includeBreakdown: settings.includeBreakdown,
    metaPhoneNumberId: settings.metaPhoneNumberId,
    hasMetaAccessToken: Boolean(settings.metaAccessToken),
    metaTemplateName: settings.metaTemplateName,
    metaTemplateLang: settings.metaTemplateLang,
    twilioAccountSid: settings.twilioAccountSid,
    hasTwilioAuthToken: Boolean(settings.twilioAuthToken),
    twilioFromNumber: settings.twilioFromNumber,
    webhookUrl: settings.webhookUrl,
    hasWebhookSecret: Boolean(settings.webhookSecret),
    updatedAt: settings.updatedAt,
  };
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "::1" ||
    host === "0:0:0:0:0:0:0:1"
  ) {
    return true;
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) {
    const parts = host.split(".").map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  } else if (ipVersion === 6) {
    if (
      host === "::" ||
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:10.") ||
      host.startsWith("::ffff:192.168.") ||
      host.startsWith("::ffff:169.254.")
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Enforces a strict HTTPS public endpoint for outbound webhook notifications.
 */
export function validatePublicWebhookUrl(rawUrl: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { valid: true, normalized: "" };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: "Webhook URL must be a valid URL." };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, error: "Webhook URL must use https://." };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, error: "Webhook URL cannot contain embedded credentials." };
  }
  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    return {
      valid: false,
      error: "Webhook URL must target a public HTTPS host, not localhost or private networks.",
    };
  }
  return { valid: true, normalized: parsed.toString() };
}

export interface UpdateWhatsAppSettingsInput {
  enabled?: boolean;
  provider?: WhatsAppNotificationProvider;
  whatsappNumber?: string;
  autoSendOnNewOrder?: boolean;
  autoSendOnTransition?: boolean;
  autoOpenWaMeOnTransition?: boolean;
  includeBreakdown?: boolean;
  metaPhoneNumberId?: string;
  metaAccessToken?: string;
  clearMetaAccessToken?: boolean;
  metaTemplateName?: string;
  metaTemplateLang?: string;
  twilioAccountSid?: string;
  twilioAuthToken?: string;
  clearTwilioAuthToken?: boolean;
  twilioFromNumber?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  clearWebhookSecret?: boolean;
}

export function saveAdminWhatsAppSettings(input: UpdateWhatsAppSettingsInput): {
  settings?: AdminWhatsAppSettings;
  error?: string;
} {
  const current = getAdminWhatsAppSettings();

  const nextProvider = input.provider ?? current.provider;
  if (!VALID_PROVIDERS.has(nextProvider)) {
    return { error: "Unsupported WhatsApp notification provider." };
  }

  const nextEnabled =
    typeof input.enabled === "boolean" ? input.enabled : current.enabled;

  const nextNumber =
    input.whatsappNumber !== undefined
      ? input.whatsappNumber.trim()
        ? normalizeWhatsAppNumber(input.whatsappNumber)
        : ""
      : current.whatsappNumber;

  if (input.whatsappNumber !== undefined && input.whatsappNumber.trim() && !nextNumber) {
    return {
      error: "Enter a valid WhatsApp number (e.g. 98XXXXXXXX or +97798XXXXXXXX).",
    };
  }

  if (nextEnabled && !nextNumber) {
    return { error: "A destination WhatsApp number is required when alerts are enabled." };
  }

  const nextWebhookUrl =
    input.webhookUrl !== undefined ? input.webhookUrl.trim() : current.webhookUrl;
  const webhookCheck = validatePublicWebhookUrl(nextWebhookUrl);
  if (!webhookCheck.valid) {
    return { error: webhookCheck.error };
  }

  const nextMetaPhoneId =
    input.metaPhoneNumberId !== undefined
      ? sanitizeText(input.metaPhoneNumberId)
      : current.metaPhoneNumberId;
  const nextMetaToken = input.clearMetaAccessToken
    ? ""
    : typeof input.metaAccessToken === "string" && input.metaAccessToken.trim()
      ? input.metaAccessToken.trim()
      : current.metaAccessToken;

  const nextTwilioSid =
    input.twilioAccountSid !== undefined
      ? sanitizeText(input.twilioAccountSid)
      : current.twilioAccountSid;
  const nextTwilioToken = input.clearTwilioAuthToken
    ? ""
    : typeof input.twilioAuthToken === "string" && input.twilioAuthToken.trim()
      ? input.twilioAuthToken.trim()
      : current.twilioAuthToken;
  const nextTwilioFrom =
    input.twilioFromNumber !== undefined
      ? sanitizePhone(input.twilioFromNumber)
      : current.twilioFromNumber;

  const nextWebhookSecret = input.clearWebhookSecret
    ? ""
    : typeof input.webhookSecret === "string" && input.webhookSecret.trim()
      ? input.webhookSecret.trim()
      : current.webhookSecret;

  if (nextEnabled && nextProvider === "meta_cloud_api" && (!nextMetaPhoneId || !nextMetaToken)) {
    return { error: "Meta WhatsApp Cloud API requires both Phone Number ID and Access Token." };
  }
  if (
    nextEnabled &&
    nextProvider === "twilio_whatsapp" &&
    (!nextTwilioSid || !nextTwilioToken || !nextTwilioFrom)
  ) {
    return {
      error: "Twilio WhatsApp requires Account SID, Auth Token, and From WhatsApp Number.",
    };
  }
  if (nextEnabled && nextProvider === "webhook" && !webhookCheck.normalized) {
    return { error: "Webhook mode requires a valid public HTTPS webhook URL." };
  }

  const updated: AdminWhatsAppSettings = {
    enabled: nextEnabled,
    provider: nextProvider,
    whatsappNumber: nextNumber,
    autoSendOnNewOrder:
      typeof input.autoSendOnNewOrder === "boolean"
        ? input.autoSendOnNewOrder
        : current.autoSendOnNewOrder,
    autoSendOnTransition:
      typeof input.autoSendOnTransition === "boolean"
        ? input.autoSendOnTransition
        : current.autoSendOnTransition,
    autoOpenWaMeOnTransition:
      typeof input.autoOpenWaMeOnTransition === "boolean"
        ? input.autoOpenWaMeOnTransition
        : current.autoOpenWaMeOnTransition,
    includeBreakdown:
      typeof input.includeBreakdown === "boolean"
        ? input.includeBreakdown
        : current.includeBreakdown,
    metaPhoneNumberId: nextMetaPhoneId,
    metaAccessToken: nextMetaToken,
    metaTemplateName:
      input.metaTemplateName !== undefined
        ? sanitizeText(input.metaTemplateName)
        : current.metaTemplateName,
    metaTemplateLang:
      input.metaTemplateLang !== undefined
        ? sanitizeText(input.metaTemplateLang) || "en"
        : current.metaTemplateLang,
    twilioAccountSid: nextTwilioSid,
    twilioAuthToken: nextTwilioToken,
    twilioFromNumber: nextTwilioFrom,
    webhookUrl: webhookCheck.normalized || "",
    webhookSecret: nextWebhookSecret,
    updatedAt: new Date().toISOString(),
  };

  writeJsonAtomic(settingsFile(), updated);
  return { settings: updated };
}

export function getWhatsAppDispatchLog(limit = 25): WhatsAppDispatchLogEntry[] {
  const file = logFile();
  if (!fs.existsSync(file)) return [];
  try {
    const raw = fs.readFileSync(file, "utf8");
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as WhatsAppDispatchLogEntry[]).slice(0, limit);
  } catch {
    return [];
  }
}

function appendDispatchLog(entry: WhatsAppDispatchLogEntry) {
  const existing = getWhatsAppDispatchLog(100);
  const next = [entry, ...existing].slice(0, 100);
  writeJsonAtomic(logFile(), next);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaMetaCloudApi(
  settings: AdminWhatsAppSettings,
  recipientDigits: string,
  messageText: string
): Promise<{ ok: boolean; error?: string }> {
  if (!settings.metaPhoneNumberId || !settings.metaAccessToken) {
    return { ok: false, error: "Meta Phone Number ID or Access Token is not configured." };
  }

  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
    settings.metaPhoneNumberId
  )}/messages`;

  const body = settings.metaTemplateName
    ? {
        messaging_product: "whatsapp",
        to: recipientDigits,
        type: "template",
        template: {
          name: settings.metaTemplateName,
          language: { code: settings.metaTemplateLang || "en" },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: messageText.slice(0, 1024) }],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipientDigits,
        type: "text",
        text: { preview_url: false, body: messageText },
      };

  const response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.metaAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    return {
      ok: false,
      error: `Meta API HTTP ${response.status}${errText ? `: ${errText.slice(0, 160)}` : ""}`,
    };
  }
  return { ok: true };
}

async function sendViaTwilioWhatsApp(
  settings: AdminWhatsAppSettings,
  recipientDigits: string,
  messageText: string
): Promise<{ ok: boolean; error?: string }> {
  if (!settings.twilioAccountSid || !settings.twilioAuthToken || !settings.twilioFromNumber) {
    return { ok: false, error: "Twilio WhatsApp credentials are incomplete." };
  }

  const fromFormatted = settings.twilioFromNumber.startsWith("+")
    ? settings.twilioFromNumber
    : `+${normalizeWhatsAppNumber(settings.twilioFromNumber) || settings.twilioFromNumber}`;

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    settings.twilioAccountSid
  )}/Messages.json`;

  const params = new URLSearchParams({
    From: `whatsapp:${fromFormatted}`,
    To: `whatsapp:+${recipientDigits}`,
    Body: messageText,
  });

  const auth = Buffer.from(
    `${settings.twilioAccountSid}:${settings.twilioAuthToken}`
  ).toString("base64");

  const response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    return {
      ok: false,
      error: `Twilio HTTP ${response.status}${errText ? `: ${errText.slice(0, 160)}` : ""}`,
    };
  }
  return { ok: true };
}

async function sendViaWebhook(
  settings: AdminWhatsAppSettings,
  recipientDigits: string,
  order: WhatsAppOrderLike,
  messageText: string,
  waMeUrl: string,
  eventType: string,
  eventLabel: string
): Promise<{ ok: boolean; error?: string }> {
  const urlCheck = validatePublicWebhookUrl(settings.webhookUrl);
  if (!urlCheck.valid || !urlCheck.normalized) {
    return { ok: false, error: urlCheck.error || "Invalid webhook URL." };
  }

  const details = extractOrderSummaryForWhatsApp(order);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (settings.webhookSecret) {
    headers["Authorization"] = `Bearer ${settings.webhookSecret}`;
  }

  const response = await fetchWithTimeout(urlCheck.normalized, {
    method: "POST",
    headers,
    body: JSON.stringify({
      source: "gorkhakart-admin",
      event: eventType,
      eventLabel,
      whatsappNumber: `+${recipientDigits}`,
      whatsappDigits: recipientDigits,
      waMeUrl,
      message: messageText,
      order: {
        id: order.id || details.orderNumber,
        orderNumber: details.orderNumber,
        name: details.customerName,
        phone: details.phone,
        address: details.address,
        landmark: details.landmark,
        items: details.items,
        totalQuantity: details.totalQuantity,
        totalNpr: details.totalNpr,
        paymentMethod: details.paymentMethod,
        paymentStatus: details.paymentStatus,
        status: details.status,
        trackingNumber: details.trackingNumber,
        createdAt: details.createdAt,
      },
      sentAt: new Date().toISOString(),
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    return {
      ok: false,
      error: `Webhook HTTP ${response.status}${errText ? `: ${errText.slice(0, 160)}` : ""}`,
    };
  }
  return { ok: true };
}

export interface DispatchWhatsAppNotificationParams {
  order: WhatsAppOrderLike;
  eventType: "new_order" | "status_transition" | "manual_fast_send" | "test";
  eventLabel: string;
  targetNumber?: string;
  dedupeKey?: string;
  ignoreEnabledGate?: boolean;
  recordManualLog?: boolean;
}

/**
 * Formats an order notification for WhatsApp and dispatches via the configured provider
 * while always returning the ready `wa.me` fast-send link and text fallback.
 */
export async function dispatchWhatsAppOrderNotification(
  params: DispatchWhatsAppNotificationParams
): Promise<WhatsAppDispatchResult> {
  const settings = getAdminWhatsAppSettings();
  const recipientDigits = normalizeWhatsAppNumber(
    params.targetNumber || settings.whatsappNumber
  );

  const messageText = formatOrderWhatsAppMessage(params.order, {
    eventLabel: params.eventLabel,
    includeBreakdown: settings.includeBreakdown,
  });
  const waMeUrl = recipientDigits
    ? buildWhatsAppWebUrl(recipientDigits, messageText)
    : "";
  const formattedNumber = formatWhatsAppDisplayNumber(recipientDigits);

  const orderId = params.order.id || params.order.orderNumber || "unknown";
  const orderNumber = params.order.orderNumber || params.order.id || "N/A";

  if (!recipientDigits) {
    return {
      attempted: false,
      dispatched: false,
      mode: settings.provider,
      whatsappNumber: "",
      formattedNumber: "",
      messageText,
      waMeUrl: "",
      error: "No destination WhatsApp number configured.",
    };
  }

  if (!params.ignoreEnabledGate && !settings.enabled) {
    return {
      attempted: false,
      dispatched: false,
      mode: settings.provider,
      whatsappNumber: recipientDigits,
      formattedNumber,
      messageText,
      waMeUrl,
    };
  }

  if (params.dedupeKey) {
    const recentLogs = getWhatsAppDispatchLog(100);
    if (
      recentLogs.some(
        (entry) => entry.dedupeKey === params.dedupeKey && entry.status === "sent"
      )
    ) {
      return {
        attempted: false,
        dispatched: true,
        deduped: true,
        mode: settings.provider,
        whatsappNumber: recipientDigits,
        formattedNumber,
        messageText,
        waMeUrl,
      };
    }
  }

  if (settings.provider === "manual_wa_me") {
    let logEntry: WhatsAppDispatchLogEntry | undefined;
    if (params.recordManualLog) {
      logEntry = {
        id: `wa-${randomUUID()}`,
        orderId,
        orderNumber,
        dedupeKey: params.dedupeKey,
        eventType: params.eventType,
        eventLabel: params.eventLabel,
        provider: "manual_wa_me",
        recipientNumber: formattedNumber,
        status: "manual_ready",
        messagePreview: messageText.slice(0, 180),
        waMeUrl,
        createdAt: new Date().toISOString(),
      };
      appendDispatchLog(logEntry);
    }
    return {
      attempted: false,
      dispatched: false,
      mode: "manual_wa_me",
      whatsappNumber: recipientDigits,
      formattedNumber,
      messageText,
      waMeUrl,
      logEntry,
    };
  }

  let sendResult: { ok: boolean; error?: string };
  try {
    if (settings.provider === "meta_cloud_api") {
      sendResult = await sendViaMetaCloudApi(settings, recipientDigits, messageText);
    } else if (settings.provider === "twilio_whatsapp") {
      sendResult = await sendViaTwilioWhatsApp(settings, recipientDigits, messageText);
    } else {
      sendResult = await sendViaWebhook(
        settings,
        recipientDigits,
        params.order,
        messageText,
        waMeUrl,
        params.eventType,
        params.eventLabel
      );
    }
  } catch (err) {
    sendResult = {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to dispatch WhatsApp alert",
    };
  }

  const logEntry: WhatsAppDispatchLogEntry = {
    id: `wa-${randomUUID()}`,
    orderId,
    orderNumber,
    dedupeKey: params.dedupeKey,
    eventType: params.eventType,
    eventLabel: params.eventLabel,
    provider: settings.provider,
    recipientNumber: formattedNumber,
    status: sendResult.ok ? "sent" : "failed",
    error: sendResult.ok ? undefined : sendResult.error,
    messagePreview: messageText.slice(0, 180),
    waMeUrl,
    createdAt: new Date().toISOString(),
  };
  appendDispatchLog(logEntry);

  return {
    attempted: true,
    dispatched: sendResult.ok,
    mode: settings.provider,
    whatsappNumber: recipientDigits,
    formattedNumber,
    messageText,
    waMeUrl,
    error: sendResult.ok ? undefined : sendResult.error,
    logEntry,
  };
}
