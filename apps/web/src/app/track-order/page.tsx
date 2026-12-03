"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Package,
  Search,
  CheckCircle2,
  Truck,
  Clock,
  MapPin,
  AlertCircle,
  PhoneCall,
  LogIn,
  ShieldCheck
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";

export default function TrackOrderPage() {
  const { user, toggleAuthPortal } = useAuthStore();
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [searched, setSearched] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState("");

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    setSearched(false);
    if (!user) {
      setError("Please sign in to track your order.");
      toggleAuthPortal(true);
      return;
    }
    const response = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(orderId)}&phone=${encodeURIComponent(phone)}`);
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Unable to find that order.");
      return;
    }
    setOrder(data.data);
    setSearched(true);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-8">
      {/* Page Title */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-text-info bg-surface-info-soft px-3 py-1 rounded-full border border-border-default">
          <Truck size={14} aria-hidden="true" />
          <span>Nepal Courier Live Tracking</span>
        </div>
        <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">
          Track Your Gorkhacart Order
        </h1>
        <p className="text-xs sm:text-sm text-text-secondary max-w-lg mx-auto">
          Enter your Order ID (starts with GK-) and the 10-digit mobile number used during checkout.
        </p>
      </div>

      {!user && (
        <div className="mx-auto max-w-2xl p-4 rounded-xl bg-surface-info-soft border border-border-default text-center space-y-2">
          <p className="text-xs text-text-primary">
            Order tracking is private to the customer who placed the order. Please sign in to view tracking updates.
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => toggleAuthPortal(true)}
              className="px-4 py-1.5 bg-accent-info hover:opacity-90 text-text-inverse font-bold text-xs rounded-lg shadow-xs inline-flex items-center gap-1.5 transition-opacity"
            >
              <LogIn size={13} aria-hidden="true" />
              <span>Sign In</span>
            </button>
            <Link
              href="/login"
              className="px-4 py-1.5 bg-surface-primary hover:bg-surface-secondary text-text-primary border border-border-default font-bold text-xs rounded-lg transition-colors"
            >
              Go to Login Page
            </Link>
          </div>
        </div>
      )}

      {error && <p role="alert" className="mx-auto max-w-2xl rounded-lg border border-border-default bg-surface-danger-soft p-3 text-center text-xs text-text-danger">{error}</p>}

      {/* Lookup Form */}
      <div className="bg-surface-primary p-6 rounded-2xl border border-border-default shadow-xs max-w-2xl mx-auto">
        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <label className="block text-xs font-bold text-text-secondary mb-1">Order Tracking ID *</label>
            <input
              type="text"
              required
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="e.g. GK-89412"
              className="w-full p-2.5 bg-input-background border border-input-border rounded-lg text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none focus:border-focus-ring"
            />
          </div>
          <div className="sm:col-span-6">
            <label className="block text-xs font-bold text-text-secondary mb-1">Registered Phone (Nepal) *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98XXXXXXXX"
              className="w-full p-2.5 bg-input-background border border-input-border rounded-lg text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none focus:border-focus-ring"
            />
          </div>
          <div className="sm:col-span-12 pt-2">
            <button
              type="submit"
              className="w-full py-2.5 btn-primary-orange font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <Search size={15} aria-hidden="true" />
              <span>Track Order Status</span>
            </button>
          </div>
        </form>
      </div>

      {/* Order Status Display */}
      {searched && order && (
        <div className="bg-surface-primary rounded-3xl p-6 sm:p-8 border border-border-default shadow-sm space-y-8 animate-in fade-in duration-200">
          {/* Header Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-border-default gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-text-primary">Order #{order.orderNumber}</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-surface-warning-soft text-text-warning border border-border-default">
                  {order.status.replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-1">
                Destination: {order.shippingAddress.address}, {order.city}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-text-muted">Payment Method:</span>
              <p className="text-sm font-bold text-text-primary">{order.paymentMethod.toUpperCase()} — Rs. {order.totalNpr.toLocaleString()}</p>
            </div>
          </div>

          {/* Timeline Stages */}
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">
              Shipment Milestones
            </h3>

            <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-border-default">
              {/* Stage 1 */}
              <div className="relative">
                <div className="absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full bg-accent-success-solid text-white flex items-center justify-center">
                  <CheckCircle2 size={14} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-text-primary">Order Confirmed</p>
                    <span className="text-[11px] text-text-muted">Oct 21, 10:30 AM</span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Order verified with seller. Inventory locked and allocated.
                  </p>
                </div>
              </div>

              {/* Stage 2 */}
              <div className="relative">
                <div className="absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full bg-accent-success-solid text-white flex items-center justify-center">
                  <CheckCircle2 size={14} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-text-primary">Packed & Dispatched</p>
                    <span className="text-[11px] text-text-muted">Oct 21, 04:15 PM</span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Package sealed at Gorkhacart Central Fulfillment Hub (Balwatar, Kathmandu).
                  </p>
                </div>
              </div>

              {/* Stage 3 (Active) */}
              <div className="relative">
                <div className="absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full bg-accent-info text-text-inverse flex items-center justify-center animate-pulse">
                  <Truck size={14} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-text-info">In Transit with Courier Partner</p>
                    <span className="text-[11px] text-text-info font-semibold">Today, 08:30 AM</span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Package arrived at Kathmandu Sorting Hub (Koteshwor). Assigned to delivery route.
                  </p>
                </div>
              </div>

              {/* Stage 4 (Pending) */}
              <div className="relative opacity-70">
                <div className="absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full bg-surface-secondary border border-border-default text-text-muted flex items-center justify-center">
                  <Clock size={14} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-text-primary">Out for Delivery</p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Rider will contact you on your registered phone before delivery.
                  </p>
                </div>
              </div>

              {/* Stage 5 (Pending) */}
              <div className="relative opacity-70">
                <div className="absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full bg-surface-secondary border border-border-default text-text-muted flex items-center justify-center">
                  <MapPin size={14} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-text-primary">Delivered & Payment Collected</p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Cash on Delivery collection and digital receipt issuance.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Need Help Box */}
          <div className="p-4 rounded-xl bg-surface-secondary border border-border-default flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PhoneCall size={20} className="text-text-info shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-text-primary">Have questions about this delivery?</p>
                <p className="text-[11px] text-text-secondary">Our customer support hotline is available 9 AM - 8 PM daily.</p>
              </div>
            </div>
            <a
              href="tel:01-4455667"
              className="px-4 py-1.5 rounded-lg bg-surface-primary border border-border-default text-xs font-bold text-text-primary hover:bg-surface-elevated transition-colors shrink-0"
            >
              Call +977-1-4455667
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
