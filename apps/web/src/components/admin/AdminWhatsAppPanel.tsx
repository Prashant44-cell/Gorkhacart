"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  History,
  KeyRound,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Webhook,
  Zap,
  AlertCircle,
} from "lucide-react";
import clsx from "clsx";
import {
  buildWhatsAppWebUrl,
  formatOrderWhatsAppMessage,
  formatWhatsAppDisplayNumber,
  normalizeWhatsAppNumber,
} from "@/lib/whatsapp-message";
import { FloatingInput } from "@/components/ui/FloatingInput";
import { MorphingButton } from "@/components/ui/MorphingButton";
import { TextScramble } from "@/components/ui/TextScramble";
import type {
  PublicAdminWhatsAppSettings,
  WhatsAppDispatchLogEntry,
  WhatsAppDispatchResult,
  WhatsAppNotificationProvider,
} from "@/lib/admin-whatsapp-server";

const PROVIDER_OPTIONS: Array<{
  id: WhatsAppNotificationProvider;
  title: string;
  badge: string;
  summary: string;
  automation: string;
}> = [
  {
    id: "manual_wa_me",
    title: "1. Instant WhatsApp Web / App (wa.me)",
    badge: "Zero Setup • Free",
    summary:
      "Saves your WhatsApp number and prepares an instant 1-click WhatsApp link with Name, Address, Items, Quantity & Total on every order row, live alert toast, and status transition.",
    automation: "1-Click Fast Send / Auto-Open on Transition",
  },
  {
    id: "meta_cloud_api",
    title: "2. Meta WhatsApp Cloud API",
    badge: "Automatic Official API",
    summary:
      "Sends WhatsApp notifications directly in the background via Graph API when the Admin live stream detects a new order or when an order transitions status.",
    automation: "Fully Automatic Background Push",
  },
  {
    id: "twilio_whatsapp",
    title: "3. Twilio WhatsApp API",
    badge: "Automatic API",
    summary:
      "Dispatches automated WhatsApp messages through your Twilio WhatsApp Business or Sandbox sender number on new orders and transitions.",
    automation: "Fully Automatic Background Push",
  },
  {
    id: "webhook",
    title: "4. Webhook / Relay (n8n, Zapier, WATI, Gateway)",
    badge: "Automatic Flexible Relay",
    summary:
      "Posts the structured order details + ready WhatsApp message text + wa.me link to your HTTPS automation webhook to trigger any custom WhatsApp bot or relay.",
    automation: "Fully Automatic Background Push",
  },
];

interface AdminWhatsAppPanelProps {
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

export function AdminWhatsAppPanel({ onSuccess, onError }: AdminWhatsAppPanelProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [provider, setProvider] = useState<WhatsAppNotificationProvider>("manual_wa_me");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [autoSendOnNewOrder, setAutoSendOnNewOrder] = useState(true);
  const [autoSendOnTransition, setAutoSendOnTransition] = useState(true);
  const [autoOpenWaMeOnTransition, setAutoOpenWaMeOnTransition] = useState(false);
  const [includeBreakdown, setIncludeBreakdown] = useState(true);

  const [metaPhoneNumberId, setMetaPhoneNumberId] = useState("");
  const [metaAccessToken, setMetaAccessToken] = useState("");
  const [hasMetaAccessToken, setHasMetaAccessToken] = useState(false);
  const [metaTemplateName, setMetaTemplateName] = useState("");
  const [metaTemplateLang, setMetaTemplateLang] = useState("en");

  const [twilioAccountSid, setTwilioAccountSid] = useState("");
  const [twilioAuthToken, setTwilioAuthToken] = useState("");
  const [hasTwilioAuthToken, setHasTwilioAuthToken] = useState(false);
  const [twilioFromNumber, setTwilioFromNumber] = useState("");

  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [hasWebhookSecret, setHasWebhookSecret] = useState(false);

  const [logs, setLogs] = useState<WhatsAppDispatchLogEntry[]>([]);
  const [localError, setLocalError] = useState("");
  const [localSuccess, setLocalSuccess] = useState("");
  const [testWaUrl, setTestWaUrl] = useState("");

  const applyLoadedSettings = useCallback(
    (json: {
      data: PublicAdminWhatsAppSettings;
      logs?: WhatsAppDispatchLogEntry[];
    }) => {
      const d = json.data;
      setEnabled(d.enabled);
      setProvider(d.provider);
      setWhatsappNumber(d.formattedNumber || d.whatsappNumber || "");
      setAutoSendOnNewOrder(d.autoSendOnNewOrder);
      setAutoSendOnTransition(d.autoSendOnTransition);
      setAutoOpenWaMeOnTransition(d.autoOpenWaMeOnTransition);
      setIncludeBreakdown(d.includeBreakdown);
      setMetaPhoneNumberId(d.metaPhoneNumberId || "");
      setHasMetaAccessToken(d.hasMetaAccessToken);
      setMetaTemplateName(d.metaTemplateName || "");
      setMetaTemplateLang(d.metaTemplateLang || "en");
      setTwilioAccountSid(d.twilioAccountSid || "");
      setHasTwilioAuthToken(d.hasTwilioAuthToken);
      setTwilioFromNumber(d.twilioFromNumber || "");
      setWebhookUrl(d.webhookUrl || "");
      setHasWebhookSecret(d.hasWebhookSecret);
      setLogs(Array.isArray(json.logs) ? json.logs : []);
    },
    []
  );

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/whatsapp/settings", { cache: "no-store" });
      const json = (await res.json()) as {
        success?: boolean;
        data?: PublicAdminWhatsAppSettings;
        logs?: WhatsAppDispatchLogEntry[];
        error?: string;
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error || "Failed to load WhatsApp settings.");
      }
      applyLoadedSettings({ data: json.data, logs: json.logs });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load WhatsApp settings.";
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  }, [applyLoadedSettings, onError]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/whatsapp/settings", { cache: "no-store" })
      .then(async (res) => {
        const json = (await res.json()) as {
          success?: boolean;
          data?: PublicAdminWhatsAppSettings;
          logs?: WhatsAppDispatchLogEntry[];
          error?: string;
        };
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.error || "Failed to load WhatsApp settings.");
        }
        if (!cancelled) {
          applyLoadedSettings({ data: json.data, logs: json.logs });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : "Failed to load WhatsApp settings.";
          setLocalError(msg);
          onError?.(msg);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyLoadedSettings, onError]);

  const normalizedDisplay = useMemo(
    () => formatWhatsAppDisplayNumber(whatsappNumber),
    [whatsappNumber]
  );

  const [sampleOrderNumber, setSampleOrderNumber] = useState("GK-208914");

  const handleRandomizeSampleOrder = () => {
    const num = Math.floor(100000 + Math.random() * 900000);
    setSampleOrderNumber(`GK-${num}`);
  };

  const sampleMessage = useMemo(
    () =>
      formatOrderWhatsAppMessage(
        {
          orderNumber: sampleOrderNumber,
          customerName: "Sita Sharma",
          phone: "9841000000",
          province: "Bagmati",
          city: "Kathmandu",
          shippingAddress: {
            fullName: "Sita Sharma",
            phone: "9841000000",
            province: "Bagmati",
            city: "Kathmandu",
            ward: "10",
            address: "New Baneshwor",
            landmark: "Opposite BICC Hall",
          },
          items: [
            { name: "Brass Tea Pot (500ml)", quantity: 2, lineTotalNpr: 1000 },
            { name: "Dhaka Topi Classic", quantity: 1, lineTotalNpr: 650 },
          ],
          subtotalNpr: 1650,
          shippingNpr: 100,
          taxNpr: 0,
          totalNpr: 1750,
          paymentMethod: "COD",
          paymentStatus: "PENDING_COD_CONFIRMATION",
          status: "confirmed",
          createdAt: new Date().toISOString(),
        },
        {
          eventLabel: "Status changed: pending_payment -> confirmed",
          includeBreakdown,
        }
      ),
    [includeBreakdown, sampleOrderNumber]
  );

  const previewWaMeUrl = useMemo(
    () => buildWhatsAppWebUrl(whatsappNumber, sampleMessage),
    [whatsappNumber, sampleMessage]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    setLocalSuccess("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/whatsapp/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          provider,
          whatsappNumber,
          autoSendOnNewOrder,
          autoSendOnTransition,
          autoOpenWaMeOnTransition,
          includeBreakdown,
          metaPhoneNumberId,
          metaAccessToken: metaAccessToken.trim() || undefined,
          metaTemplateName,
          metaTemplateLang,
          twilioAccountSid,
          twilioAuthToken: twilioAuthToken.trim() || undefined,
          twilioFromNumber,
          webhookUrl,
          webhookSecret: webhookSecret.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: PublicAdminWhatsAppSettings;
        logs?: WhatsAppDispatchLogEntry[];
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error || "Could not save WhatsApp alert settings.");
      }

      setHasMetaAccessToken(json.data.hasMetaAccessToken);
      setHasTwilioAuthToken(json.data.hasTwilioAuthToken);
      setHasWebhookSecret(json.data.hasWebhookSecret);
      setMetaAccessToken("");
      setTwilioAuthToken("");
      setWebhookSecret("");
      if (Array.isArray(json.logs)) setLogs(json.logs);

      const okMsg = json.message || "Admin WhatsApp notification settings saved.";
      setLocalSuccess(okMsg);
      onSuccess?.(okMsg);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("gk:admin-whatsapp-updated"));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save WhatsApp settings.";
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleTestDispatch = async () => {
    setLocalError("");
    setLocalSuccess("");
    setTestWaUrl("");

    if (!normalizeWhatsAppNumber(whatsappNumber)) {
      setLocalError("Enter a valid destination WhatsApp number before testing.");
      return;
    }

    setTesting(true);
    try {
      const res = await fetch("/api/admin/whatsapp/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isTest: true,
          targetNumber: whatsappNumber,
          recordManualLog: true,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        result?: WhatsAppDispatchResult;
        logs?: WhatsAppDispatchLogEntry[];
        error?: string;
      };
      if (!res.ok || !json.success || !json.result) {
        throw new Error(json.error || "Failed to generate WhatsApp test notification.");
      }

      if (Array.isArray(json.logs)) setLogs(json.logs);
      if (json.result.waMeUrl) setTestWaUrl(json.result.waMeUrl);

      if (json.result.mode === "manual_wa_me") {
        if (json.result.waMeUrl && typeof window !== "undefined") {
          window.open(json.result.waMeUrl, "_blank", "noopener,noreferrer");
        }
        setLocalSuccess(
          `WhatsApp fast-send link ready for ${json.result.formattedNumber}. Click the link below if your browser blocked the new tab.`
        );
      } else if (json.result.dispatched) {
        setLocalSuccess(
          `Test WhatsApp alert dispatched automatically via ${json.result.mode} to ${json.result.formattedNumber}.`
        );
      } else {
        throw new Error(
          json.result.error ||
            "Automated provider dispatch failed; you can still use the wa.me fallback link below."
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "WhatsApp test dispatch failed.";
      setLocalError(msg);
    } finally {
      setTesting(false);
    }
  };

  const handleCopyPreview = async () => {
    try {
      await navigator.clipboard.writeText(sampleMessage);
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (loading) {
    return (
      <div className="bg-surface-primary rounded-3xl border border-border-default p-10 flex items-center justify-center gap-2 text-xs text-text-secondary">
        <Loader2 size={16} className="animate-spin text-text-info" />
        <span>Loading Admin WhatsApp Alert settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="admin-whatsapp-panel">
      {/* Feedback Banners */}
      {localError && (
        <div className="p-4 rounded-2xl bg-surface-danger-soft border border-border-default text-text-danger text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{localError}</span>
          </div>
          {testWaUrl && (
            <a
              href={testWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 rounded-xl bg-accent-success-solid text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
            >
              <MessageCircle size={13} />
              <span>Open in WhatsApp</span>
            </a>
          )}
        </div>
      )}

      {localSuccess && (
        <div className="p-4 rounded-2xl bg-surface-success-soft border border-border-default text-text-success text-xs font-semibold flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{localSuccess}</span>
          </div>
          {testWaUrl && (
            <a
              href={testWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-accent-success-solid text-white text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <ExternalLink size={13} />
              <span>Open Test Message in WhatsApp</span>
            </a>
          )}
        </div>
      )}

      {/* Overview Header */}
      <div className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-text-primary flex items-center gap-2">
              <MessageCircle size={18} className="text-text-success" aria-hidden="true" />
              <span>Admin WhatsApp Order & Transition Notifications</span>
            </h2>
            <p className="text-xs text-text-secondary max-w-2xl">
              Send structured order details (Customer Name, Phone, Address, Items & Quantity, Total,
              and Order Status) directly from the Admin Panel whenever an order arrives or changes
              status—with zero changes to customer checkout or storefront pages.
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-surface-secondary border border-border-default cursor-pointer text-xs font-bold text-text-primary">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded border-input-border text-accent-info focus:ring-focus-ring"
            />
            <span>{enabled ? "WhatsApp Alerts Enabled" : "Enable WhatsApp Alerts"}</span>
          </label>
        </div>

        {/* 4 Ways / Providers Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {PROVIDER_OPTIONS.map((option) => {
            const active = provider === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setProvider(option.id)}
                className={clsx(
                  "text-left p-4 rounded-2xl border transition-all space-y-1.5",
                  active
                    ? "bg-surface-info-soft border-accent-info shadow-xs"
                    : "bg-surface-secondary border-border-default hover:border-accent-info/60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-text-primary">
                    {option.title}
                  </span>
                  <span
                    className={clsx(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full border border-border-default shrink-0",
                      active
                        ? "bg-accent-info text-text-inverse"
                        : "bg-surface-primary text-text-secondary"
                    )}
                  >
                    {option.badge}
                  </span>
                </div>
                <p className="text-[11px] text-text-secondary leading-relaxed">
                  {option.summary}
                </p>
                <div className="text-[10px] font-bold text-text-info flex items-center gap-1 pt-0.5">
                  <Zap size={11} />
                  <span>{option.automation}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Settings Form & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-5 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FloatingInput
                type="text"
                label="Destination WhatsApp Number (Admin / Dispatch)"
                leadingIcon={<Phone size={15} />}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="9800000000 or +9779800000000"
                className="font-mono"
              />
              <p className="text-[11px] text-text-muted mt-1">
                {normalizedDisplay
                  ? `Formatted for WhatsApp: ${normalizedDisplay}`
                  : "Nepali 10-digit numbers (98/97/96...) automatically normalize to +977."}
              </p>
            </div>
          </div>

          {/* Triggers & Behavior */}
          <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-2.5">
            <h3 className="text-[11px] font-extrabold uppercase text-text-secondary">
              Fast Transition & Trigger Rules
            </h3>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSendOnTransition}
                onChange={(e) => setAutoSendOnTransition(e.target.checked)}
                className="mt-0.5 rounded border-input-border text-accent-info"
              />
              <div>
                <span className="font-bold text-text-primary block">
                  Notify on Order Status Transition (Confirmed / Shipped / Delivered / Cancelled)
                </span>
                <span className="text-[11px] text-text-secondary">
                  Automatically fires background API / webhook notifications (or prepares a fast
                  WhatsApp transition link) right inside Orders Management.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSendOnNewOrder}
                onChange={(e) => setAutoSendOnNewOrder(e.target.checked)}
                className="mt-0.5 rounded border-input-border text-accent-info"
              />
              <div>
                <span className="font-bold text-text-primary block">
                  Auto-dispatch when Live Admin Stream detects a New Order
                </span>
                <span className="text-[11px] text-text-secondary">
                  Applies to automated modes (Meta Cloud API, Twilio, or Webhook) when new customer
                  orders arrive while Admin is open.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoOpenWaMeOnTransition}
                onChange={(e) => setAutoOpenWaMeOnTransition(e.target.checked)}
                className="mt-0.5 rounded border-input-border text-accent-info"
              />
              <div>
                <span className="font-bold text-text-primary block">
                  Fast-open WhatsApp Web immediately on status transition (wa.me mode)
                </span>
                <span className="text-[11px] text-text-secondary">
                  Opens the pre-filled WhatsApp message tab as soon as you click Confirm / Ship /
                  Deliver in Orders Management.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBreakdown}
                onChange={(e) => setIncludeBreakdown(e.target.checked)}
                className="mt-0.5 rounded border-input-border text-accent-info"
              />
              <div>
                <span className="font-bold text-text-primary block">
                  Include price, delivery fee & VAT breakdown in message
                </span>
              </div>
            </label>
          </div>

          {/* Provider Credentials */}
          {provider === "meta_cloud_api" && (
            <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-3">
              <div className="flex items-center gap-2 text-text-info font-bold">
                <ShieldCheck size={15} />
                <span>Meta WhatsApp Cloud API Credentials</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FloatingInput
                  type="text"
                  label="Phone Number ID"
                  value={metaPhoneNumberId}
                  onChange={(e) => setMetaPhoneNumberId(e.target.value)}
                  placeholder="e.g. 102938475610293"
                  className="font-mono text-xs"
                />
                <FloatingInput
                  type="password"
                  label={`Access Token${hasMetaAccessToken ? " (Saved)" : ""}`}
                  value={metaAccessToken}
                  onChange={(e) => setMetaAccessToken(e.target.value)}
                  placeholder={
                    hasMetaAccessToken
                      ? "Leave blank to keep saved token"
                      : "Permanent or System User Token"
                  }
                  className="text-xs"
                />
                <FloatingInput
                  type="text"
                  label="Template Name (Optional)"
                  value={metaTemplateName}
                  onChange={(e) => setMetaTemplateName(e.target.value)}
                  placeholder="e.g. order_alert_template"
                  className="text-xs"
                />
                <FloatingInput
                  type="text"
                  label="Template Language Code"
                  value={metaTemplateLang}
                  onChange={(e) => setMetaTemplateLang(e.target.value)}
                  placeholder="en"
                  className="text-xs"
                />
              </div>
            </div>
          )}

          {provider === "twilio_whatsapp" && (
            <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-3">
              <div className="flex items-center gap-2 text-text-info font-bold">
                <KeyRound size={15} />
                <span>Twilio WhatsApp Credentials</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FloatingInput
                  type="text"
                  label="Account SID"
                  value={twilioAccountSid}
                  onChange={(e) => setTwilioAccountSid(e.target.value)}
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="font-mono text-xs"
                />
                <FloatingInput
                  type="password"
                  label={`Auth Token${hasTwilioAuthToken ? " (Saved)" : ""}`}
                  value={twilioAuthToken}
                  onChange={(e) => setTwilioAuthToken(e.target.value)}
                  placeholder={
                    hasTwilioAuthToken ? "Leave blank to keep saved token" : "Twilio Auth Token"
                  }
                  className="text-xs"
                />
                <div className="sm:col-span-2">
                  <FloatingInput
                    type="text"
                    label="Twilio From WhatsApp Number"
                    value={twilioFromNumber}
                    onChange={(e) => setTwilioFromNumber(e.target.value)}
                    placeholder="+14155238886"
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {provider === "webhook" && (
            <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-3">
              <div className="flex items-center gap-2 text-text-info font-bold">
                <Webhook size={15} />
                <span>HTTPS Webhook / Relay Configuration</span>
              </div>
              <div className="space-y-3">
                <FloatingInput
                  type="url"
                  label="Public HTTPS Webhook URL"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://your-n8n-or-gateway.example.com/webhook/gorkhakart-orders"
                  className="font-mono text-xs"
                />
                <FloatingInput
                  type="password"
                  label={`Bearer Secret Header (Optional)${hasWebhookSecret ? " (Saved)" : ""}`}
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  placeholder={
                    hasWebhookSecret ? "Leave blank to keep saved secret" : "Optional Bearer token"
                  }
                  className="text-xs"
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-accent-info text-text-inverse font-bold hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-2 shadow-xs"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
              <span>{saving ? "Saving..." : "Save WhatsApp Settings"}</span>
            </button>

            <button
              type="button"
              disabled={testing}
              onClick={handleTestDispatch}
              className="px-4 py-2.5 rounded-xl bg-accent-success-solid text-white font-bold hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-2 shadow-xs"
            >
              {testing ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              <span>
                {provider === "manual_wa_me" ? "Test Fast-Send in WhatsApp" : "Send Test WhatsApp"}
              </span>
            </button>

            <MorphingButton
              buttonText="Quick Send to Number"
              inputType="tel"
              placeholder="Enter WhatsApp (98XXXXXXXX)..."
              submitLabel="Send"
              variant="surface"
              icon={<MessageCircle size={14} />}
              onSubmit={async (customNum) => {
                setWhatsappNumber(customNum);
                const res = await fetch("/api/admin/whatsapp/notify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    isTest: true,
                    targetNumber: customNum,
                    recordManualLog: true,
                  }),
                });
                const json = (await res.json()) as {
                  success?: boolean;
                  result?: WhatsAppDispatchResult;
                  logs?: WhatsAppDispatchLogEntry[];
                  error?: string;
                };
                if (!res.ok || !json.success || !json.result) {
                  throw new Error(json.error || "Failed to send WhatsApp test.");
                }
                if (Array.isArray(json.logs)) setLogs(json.logs);
                if (json.result.waMeUrl) {
                  setTestWaUrl(json.result.waMeUrl);
                  if (json.result.mode === "manual_wa_me" && typeof window !== "undefined") {
                    window.open(json.result.waMeUrl, "_blank", "noopener,noreferrer");
                  }
                }
              }}
            />
          </div>
        </form>

        {/* Live Message Format Preview */}
        <div className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-sm font-extrabold text-text-primary">
                  Message Format Preview
                </h3>
                <p className="text-[11px] font-mono text-text-info">
                  Order <TextScramble prefix="#" text={sampleOrderNumber} />
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRandomizeSampleOrder}
                  className="px-2.5 py-1 rounded-lg bg-surface-info-soft border border-border-default text-[11px] font-bold text-text-info hover:opacity-90"
                >
                  Scramble #
                </button>
                <button
                  type="button"
                  onClick={handleCopyPreview}
                  className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-border-default text-[11px] font-bold text-text-secondary hover:text-text-primary inline-flex items-center gap-1"
                >
                  <Copy size={12} />
                  <span>{copiedPreview ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>
            <pre className="p-4 rounded-2xl bg-surface-secondary border border-border-default text-[11px] text-text-primary whitespace-pre-wrap font-mono leading-relaxed overflow-x-auto">
              {sampleMessage}
            </pre>
          </div>

          {previewWaMeUrl && (
            <a
              href={previewWaMeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-surface-success-soft hover:opacity-90 border border-border-default text-text-success text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <MessageCircle size={14} />
              <span>Preview on WhatsApp Web</span>
              <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>

      {/* Recent Dispatch History */}
      <div className="bg-surface-primary rounded-3xl border border-border-default shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-border-subtle flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History size={16} className="text-text-info" />
            <h3 className="text-sm font-extrabold text-text-primary">
              Recent WhatsApp Dispatch Log
            </h3>
          </div>
          <button
            type="button"
            onClick={loadSettings}
            className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border-default text-[11px] font-bold text-text-primary inline-flex items-center gap-1.5"
          >
            <RefreshCw size={12} />
            <span>Refresh Log</span>
          </button>
        </div>

        {logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-muted">
            No WhatsApp order notifications dispatched yet. Save a WhatsApp number and run a test or
            transition an order status.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-border-subtle">
              <thead className="bg-surface-secondary text-text-secondary uppercase font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Event / Transition</th>
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Fast Fallback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-surface-secondary transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-text-primary">
                      <TextScramble prefix="#" text={entry.orderNumber} />
                      <div className="text-[10px] font-sans text-text-muted">
                        {new Date(entry.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-text-secondary">
                      <div className="font-semibold text-text-primary">{entry.eventLabel}</div>
                      {entry.error && (
                        <div className="text-[11px] text-text-danger mt-0.5">{entry.error}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-text-primary">
                      {entry.recipientNumber}
                    </td>
                    <td className="py-3 px-4 uppercase text-[11px] text-text-secondary">
                      {entry.provider}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={clsx(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-border-default",
                          entry.status === "sent" && "bg-surface-success-soft text-text-success",
                          entry.status === "manual_ready" &&
                            "bg-surface-info-soft text-text-info",
                          entry.status === "failed" && "bg-surface-danger-soft text-text-danger"
                        )}
                      >
                        {entry.status === "manual_ready" ? "wa.me Ready" : entry.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {entry.waMeUrl && (
                        <a
                          href={entry.waMeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-success-soft text-text-success border border-border-default text-[11px] font-bold hover:opacity-90"
                        >
                          <MessageCircle size={12} />
                          <span>Open WhatsApp</span>
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
