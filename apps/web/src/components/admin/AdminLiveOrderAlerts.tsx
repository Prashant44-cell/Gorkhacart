"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  CheckCheck,
  ExternalLink,
  MessageCircle,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import {
  buildWhatsAppWebUrl,
  formatOrderWhatsAppMessage,
} from "@/lib/whatsapp-message";
import type { PublicAdminWhatsAppSettings } from "@/lib/admin-whatsapp-server";
import { TextScramble } from "@/components/ui/TextScramble";

export interface LiveOrderAlertItem {
  id: string;
  orderNumber: string;
  customerName: string;
  phone?: string;
  city: string;
  address?: string;
  totalQuantity?: number;
  items?: Array<{ name: string; quantity: number }>;
  totalNpr: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

const LAST_SEEN_KEY = "gk_admin_orders_last_seen_at";
const SOUND_PREF_KEY = "gk_admin_orders_sound_enabled";

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function playOrderChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext || (window as WebkitWindow).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const playTone = (freq: number, startDelay: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startDelay);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + startDelay);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + startDelay + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startDelay);
      osc.stop(ctx.currentTime + startDelay + duration);
    };
    playTone(587.33, 0, 0.14);
    playTone(880, 0.12, 0.22);
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore blocked audio contexts in strict/headless browsers
  }
}

function showBrowserPushNotification(order: LiveOrderAlertItem) {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  if (Notification.permission !== "granted") return;
  try {
    const notif = new Notification(`New Order #${order.orderNumber}`, {
      body: `${order.customerName} (${order.city}) • Rs. ${order.totalNpr.toLocaleString()} (${order.paymentMethod})`,
      tag: `gk-order-${order.orderNumber}`,
    });
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
  } catch {
    // Ignore restricted Notification constructor environments
  }
}

export function AdminLiveOrderAlerts() {
  const { user, ready } = useAdminAuthStore();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [isOpen, setIsOpen] = useState(false);
  const [alerts, setAlerts] = useState<LiveOrderAlertItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeToast, setActiveToast] = useState<LiveOrderAlertItem | null>(null);
  const [streamStatus, setStreamStatus] = useState<"live" | "polling" | "connecting">(
    "connecting"
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return localStorage.getItem(SOUND_PREF_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const [pushPermission, setPushPermission] = useState<NotificationPermission>(() => {
    if (typeof window === "undefined" || typeof Notification === "undefined") {
      return "default";
    }
    return Notification.permission;
  });

  const panelRef = useRef<HTMLDivElement>(null);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const soundEnabledRef = useRef(soundEnabled);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [waSettings, setWaSettings] = useState<PublicAdminWhatsAppSettings | null>(null);
  const waSettingsRef = useRef<PublicAdminWhatsAppSettings | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    waSettingsRef.current = waSettings;
  }, [waSettings]);

  // Load sanitized admin WhatsApp settings and stay synced on updates
  useEffect(() => {
    if (!ready || !user || user.role !== "admin") return;
    let active = true;

    const loadWaSettings = async () => {
      try {
        const res = await fetch("/api/admin/whatsapp/settings", { cache: "no-store" });
        if (!res?.ok) return;
        const json = (await res.json()) as {
          success?: boolean;
          data?: PublicAdminWhatsAppSettings;
        };
        if (active && json?.success && json.data) {
          setWaSettings(json.data);
        }
      } catch {
        // Ignore transient or mocked test fetch environments
      }
    };

    void loadWaSettings();
    window.addEventListener("gk:admin-whatsapp-updated", loadWaSettings);
    return () => {
      active = false;
      window.removeEventListener("gk:admin-whatsapp-updated", loadWaSettings);
    };
  }, [ready, user]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const announceNewOrders = useCallback((incoming: LiveOrderAlertItem[]) => {
    if (incoming.length === 0) return;

    const fresh = incoming.filter((item) => {
      const key = item.id || item.orderNumber;
      if (knownIdsRef.current.has(key)) return false;
      knownIdsRef.current.add(key);
      return true;
    });

    if (fresh.length === 0) return;

    setAlerts((prev) => [...fresh, ...prev].slice(0, 20));
    setUnreadCount((prev) => prev + fresh.length);
    setActiveToast(fresh[0]);

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setActiveToast(null);
    }, 8000);

    if (soundEnabledRef.current) {
      playOrderChime();
    }

    for (const ord of fresh.slice(0, 2)) {
      showBrowserPushNotification(ord);
    }

    const currentWa = waSettingsRef.current;
    if (
      currentWa?.enabled &&
      currentWa.autoSendOnNewOrder &&
      currentWa.provider !== "manual_wa_me" &&
      currentWa.whatsappNumber
    ) {
      for (const ord of fresh.slice(0, 5)) {
        void fetch("/api/admin/whatsapp/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: ord.id || ord.orderNumber,
            eventType: "new_order",
            eventLabel: "New Order Placed",
            dedupeKey: `new-order:${ord.id || ord.orderNumber}`,
          }),
        }).catch(() => {});
      }
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("gk:admin-new-orders", { detail: { newOrders: fresh } })
      );
    }
  }, []);

  const handleSnapshotOrders = useCallback(
    (orders: LiveOrderAlertItem[]) => {
      let lastSeenIso = "";
      try {
        lastSeenIso = localStorage.getItem(LAST_SEEN_KEY) || "";
      } catch {
        // ignore storage errors
      }

      if (!lastSeenIso) {
        // First initialization: seed existing order IDs cleanly without false alerts
        for (const o of orders) {
          knownIdsRef.current.add(o.id || o.orderNumber);
        }
        try {
          const newestAt = orders[0]?.createdAt || new Date().toISOString();
          localStorage.setItem(LAST_SEEN_KEY, newestAt);
        } catch {
          // ignore
        }
        return;
      }

      const missedNewOrders: LiveOrderAlertItem[] = [];
      for (const o of orders) {
        const key = o.id || o.orderNumber;
        if (o.createdAt && o.createdAt > lastSeenIso && !knownIdsRef.current.has(key)) {
          missedNewOrders.push(o);
        } else {
          knownIdsRef.current.add(key);
        }
      }

      if (missedNewOrders.length > 0) {
        announceNewOrders(missedNewOrders);
      }
    },
    [announceNewOrders]
  );

  // Connect live SSE stream with graceful polling fallback
  useEffect(() => {
    if (!ready || !user || user.role !== "admin") return;

    let cancelled = false;
    let eventSource: EventSource | null = null;
    let fallbackPollTimer: ReturnType<typeof setInterval> | null = null;
    let seededFromPoll = false;

    const pollOrders = async () => {
      if (cancelled) return;
      try {
        const res = await fetch("/api/admin/orders", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (!json?.success || !Array.isArray(json.data)) return;

        const mapped: LiveOrderAlertItem[] = json.data.slice(0, 20).map((o: LiveOrderAlertItem & { totalAmount?: number }) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: o.customerName || "Customer",
          phone: o.phone,
          city: o.city || "Nepal",
          address: o.address,
          totalQuantity: o.totalQuantity ?? o.items?.reduce((sum, i) => sum + (Number(i.quantity) || 1), 0),
          items: o.items,
          totalNpr: Number(o.totalNpr ?? o.totalAmount ?? 0),
          paymentMethod: String(o.paymentMethod || "COD").toUpperCase(),
          status: o.status,
          createdAt: o.createdAt,
        }));

        if (!seededFromPoll && knownIdsRef.current.size === 0) {
          seededFromPoll = true;
          handleSnapshotOrders(mapped);
        } else {
          announceNewOrders(mapped);
        }
      } catch {
        // ignore transient network error
      }
    };

    const startPollingFallback = () => {
      if (cancelled || fallbackPollTimer) return;
      setStreamStatus("polling");
      void pollOrders();
      fallbackPollTimer = setInterval(pollOrders, 10000);
    };

    if (typeof EventSource !== "undefined") {
      try {
        eventSource = new EventSource("/api/admin/orders/stream");

        eventSource.addEventListener("snapshot", (event: MessageEvent) => {
          if (cancelled) return;
          setStreamStatus("live");
          try {
            const payload = JSON.parse(event.data) as {
              orders?: LiveOrderAlertItem[];
            };
            if (Array.isArray(payload.orders)) {
              handleSnapshotOrders(payload.orders);
            }
          } catch {
            // ignore malformed payload
          }
        });

        eventSource.addEventListener("new-orders", (event: MessageEvent) => {
          if (cancelled) return;
          setStreamStatus("live");
          try {
            const payload = JSON.parse(event.data) as {
              newOrders?: LiveOrderAlertItem[];
            };
            if (Array.isArray(payload.newOrders)) {
              announceNewOrders(payload.newOrders);
            }
          } catch {
            // ignore malformed payload
          }
        });

        eventSource.onerror = () => {
          if (cancelled) return;
          if (eventSource && eventSource.readyState === EventSource.CLOSED) {
            startPollingFallback();
          } else {
            setStreamStatus("polling");
            void pollOrders();
          }
        };
      } catch {
        startPollingFallback();
      }
    } else {
      startPollingFallback();
    }

    return () => {
      cancelled = true;
      if (eventSource) {
        eventSource.close();
      }
      if (fallbackPollTimer) {
        clearInterval(fallbackPollTimer);
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [ready, user, handleSnapshotOrders, announceNewOrders]);

  const markAllRead = () => {
    setUnreadCount(0);
    try {
      const latestAt = alerts[0]?.createdAt || new Date().toISOString();
      localStorage.setItem(LAST_SEEN_KEY, latestAt);
    } catch {
      // ignore
    }
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_PREF_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const requestDesktopPush = async () => {
    if (typeof Notification === "undefined") return;
    try {
      const result = await Notification.requestPermission();
      setPushPermission(result);
    } catch {
      // ignore permission denial
    }
  };

  const buildAlertWaMeUrl = (order: LiveOrderAlertItem): string => {
    if (!waSettings?.whatsappNumber) return "";
    const msg = formatOrderWhatsAppMessage(
      {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        phone: order.phone,
        city: order.city,
        address: order.address,
        items: order.items,
        totalNpr: order.totalNpr,
        paymentMethod: order.paymentMethod,
        status: order.status,
        createdAt: order.createdAt,
      },
      {
        eventLabel: "New Order Alert",
        includeBreakdown: waSettings.includeBreakdown,
      }
    );
    return buildWhatsAppWebUrl(waSettings.whatsappNumber, msg);
  };

  return (
    <>
      <div className="relative" ref={panelRef}>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="true"
          aria-label={`Order notifications${unreadCount > 0 ? ` (${unreadCount} new)` : ""}`}
          title="Live Order Alerts & Push Settings"
          className="relative p-2 rounded-xl bg-surface-primary hover:bg-surface-elevated border border-border-default hover:border-accent-info text-text-secondary hover:text-text-primary transition-all shadow-2xs min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-2 focus-visible:outline-focus-ring"
        >
          {unreadCount > 0 ? (
            <BellRing size={18} className="text-text-accent" aria-hidden="true" />
          ) : (
            <Bell size={18} aria-hidden="true" />
          )}
          {unreadCount > 0 && (
            <span
              data-testid="admin-unread-order-badge"
              className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-accent-primary text-white text-[10px] font-semibold flex items-center justify-center border-2 border-surface-header shadow-xs"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <div
            role="region"
            aria-label="Live order alerts"
            className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface-elevated rounded-2xl border border-border-default shadow-xl z-50 overflow-hidden"
          >
            <div className="p-3.5 border-b border-border-subtle bg-surface-secondary flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag size={15} className="text-text-info" aria-hidden="true" />
                <span className="text-xs font-semibold text-text-primary">
                  Order Alerts
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-success-soft text-text-success border border-border-default font-medium">
                  {streamStatus === "live"
                    ? "Live Push"
                    : streamStatus === "polling"
                      ? "Auto Sync"
                      : "Connecting"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleSound}
                  title={soundEnabled ? "Mute alert chime" : "Enable alert chime"}
                  aria-label={soundEnabled ? "Mute alert chime" : "Enable alert chime"}
                  className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-primary border border-transparent hover:border-border-default transition-colors"
                >
                  {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-text-info hover:bg-surface-info-soft transition-colors"
                  >
                    <CheckCheck size={13} />
                    <span>Mark read</span>
                  </button>
                )}
              </div>
            </div>

            {mounted && typeof Notification !== "undefined" && pushPermission !== "granted" && (
              <div className="px-3.5 py-2.5 bg-surface-info-soft border-b border-border-subtle flex items-center justify-between gap-2 text-[11px]">
                <span className="text-text-secondary">
                  {pushPermission === "denied"
                    ? "Browser notifications blocked in site settings."
                    : "Enable desktop push notifications for new orders."}
                </span>
                {pushPermission === "default" && (
                  <button
                    type="button"
                    onClick={requestDesktopPush}
                    className="px-2.5 py-1 rounded-lg bg-accent-info text-text-inverse font-medium shrink-0 hover:opacity-90"
                  >
                    Enable Push
                  </button>
                )}
              </div>
            )}

            <div className="max-h-72 overflow-y-auto divide-y divide-border-subtle">
              {alerts.length === 0 ? (
                <div className="p-6 text-center space-y-1.5">
                  <p className="text-xs font-medium text-text-primary">
                    Listening for incoming orders
                  </p>
                  <p className="text-[11px] text-text-muted">
                    New customer checkouts will appear here automatically.
                  </p>
                </div>
              ) : (
                alerts.map((order) => {
                  const waHref = buildAlertWaMeUrl(order);
                  return (
                    <div
                      key={order.id || order.orderNumber}
                      className="p-3.5 hover:bg-surface-secondary transition-colors space-y-2"
                    >
                      <Link
                        href="/admin?tab=orders"
                        onClick={() => {
                          markAllRead();
                          setIsOpen(false);
                        }}
                        className="block"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-text-primary">
                            <TextScramble prefix="#" text={order.orderNumber} />
                          </span>
                          <span className="font-semibold text-text-accent">
                            Rs. {order.totalNpr.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-text-secondary mt-1 gap-2">
                          <span className="truncate">
                            {order.customerName} &bull; {order.address || order.city}
                            {order.totalQuantity ? ` • Qty: ${order.totalQuantity}` : ""}
                          </span>
                          <span className="uppercase text-text-muted shrink-0">
                            {order.paymentMethod}
                          </span>
                        </div>
                      </Link>
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-success-soft text-text-success border border-border-default text-[11px] font-bold hover:opacity-90"
                        >
                          <MessageCircle size={12} />
                          <span>Send WhatsApp</span>
                        </a>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-2.5 border-t border-border-subtle bg-surface-secondary">
              <Link
                href="/admin?tab=orders"
                onClick={() => {
                  markAllRead();
                  setIsOpen(false);
                }}
                className="w-full py-2 px-3 rounded-xl bg-surface-primary hover:bg-surface-elevated border border-border-default text-xs font-medium text-text-info flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Open Orders Management</span>
                <ExternalLink size={13} />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Live Floating New-Order Alert Toast */}
      {activeToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="admin-new-order-toast"
          className="fixed bottom-5 right-5 z-[110] w-80 sm:w-96 rounded-2xl bg-surface-elevated border border-accent-info shadow-2xl p-4 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-surface-accent-soft text-text-accent border border-border-default flex items-center justify-center shrink-0">
                <BellRing size={16} />
              </div>
              <div>
                <p className="text-xs font-semibold text-text-primary">
                  New Order Placed:{" "}
                  <TextScramble prefix="#" text={activeToast.orderNumber} className="font-mono" />
                </p>
                <p className="text-[11px] text-text-secondary">
                  {activeToast.customerName} &bull; {activeToast.address || activeToast.city}
                  {activeToast.totalQuantity ? ` • Qty: ${activeToast.totalQuantity}` : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveToast(null)}
              aria-label="Dismiss order alert"
              className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
            >
              <X size={15} />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle text-xs">
            <span className="font-semibold text-text-accent">
              Rs. {activeToast.totalNpr.toLocaleString()} ({activeToast.paymentMethod})
            </span>
            <div className="flex items-center gap-1.5">
              {buildAlertWaMeUrl(activeToast) ? (
                <a
                  href={buildAlertWaMeUrl(activeToast)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-accent-success-solid text-white font-semibold hover:opacity-90 inline-flex items-center gap-1"
                >
                  <MessageCircle size={12} />
                  <span>WhatsApp</span>
                </a>
              ) : (
                <Link
                  href="/admin?tab=whatsapp-alerts"
                  onClick={() => setActiveToast(null)}
                  className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-border-default text-text-secondary font-medium hover:text-text-primary inline-flex items-center gap-1"
                >
                  <MessageCircle size={12} />
                  <span>WhatsApp Setup</span>
                </Link>
              )}
              <Link
                href="/admin?tab=orders"
                onClick={() => {
                  markAllRead();
                  setActiveToast(null);
                }}
                className="px-3 py-1 rounded-lg bg-accent-info text-text-inverse font-medium hover:opacity-90"
              >
                View Order
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
