"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart-store";
import { useAuthStore } from "@/store/authStore";
import {
  X,
  CheckCircle2,
  MapPin,
  CreditCard,
  ChevronRight,
  Truck,
  ShieldCheck,
  Package,
  QrCode
} from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

export function CheckoutOverlay() {
  const router = useRouter();
  const { isCheckoutOpen, toggleCheckout, items, getTotal, clearCart } = useCartStore();
  const { token, toggleAuthPortal, user } = useAuthStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmedOrderId, setConfirmedOrderId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ESEWA" | "KHALTI" | "FONEPAY">("COD");

  // Form State
  const [address, setAddress] = useState({
    fullName: user?.name || "",
    phone: "",
    province: "Bagmati Province",
    city: "Kathmandu",
    street: "",
    landmark: ""
  });

  const platformFee = 10;
  const deliveryFee = 50;
  const grandTotal = getTotal() + platformFee + deliveryFee;

  const handlePlaceOrder = async () => {
    // Shared Single Checkout Workflow: Route directly to authoritative /checkout page
    toggleCheckout(false);
    router.push("/checkout");
  };

  const handleClose = () => {
    setIsSuccess(false);
    setSubmitError("");
    toggleCheckout(false);
    setStep(1);
  };

  if (!isCheckoutOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        onClick={handleClose}
      />

      {/* Modal Content */}
      <div className="relative w-full max-w-2xl bg-surface-elevated rounded-3xl overflow-hidden border border-border-default shadow-2xl flex flex-col max-h-[92vh] z-10 animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border-default bg-surface-secondary">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-text-primary tracking-tight">Checkout</span>
            <span className="text-[10px] font-bold text-text-info bg-surface-info-soft px-2 py-0.5 rounded-full border border-border-default">
              🇳🇵 Deliver in Nepal
            </span>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-text-muted hover:text-text-primary rounded-full hover:bg-surface-primary transition-colors"
            aria-label="Close Checkout"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          {isSuccess ? (
            <div className="flex flex-col items-center justify-center text-center py-8 space-y-5 animate-in fade-in duration-200">
              <div className="w-20 h-20 rounded-full bg-surface-success-soft text-text-success border border-border-default flex items-center justify-center">
                <CheckCircle2 size={44} />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-extrabold text-text-primary">
                  Order Confirmed!
                </h3>
                <p className="text-xs text-text-secondary max-w-sm mx-auto">
                  Your order has been verified and dispatched to Gorkhacart Kathmandu Fulfillment Hub.
                </p>
              </div>

              {/* Order ID Tag */}
              <div className="p-4 rounded-2xl bg-surface-info-soft border border-border-default text-center space-y-1 w-full max-w-sm">
                <span className="text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                  Your Tracking ID
                </span>
                <p className="text-2xl font-black text-text-info tracking-wider">
                  {confirmedOrderId}
                </p>
                <p className="text-[11px] text-text-secondary">
                  Total: <span className="font-bold">Rs. {grandTotal.toLocaleString()}</span> via {paymentMethod}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm pt-2">
                <Link
                  href="/track-order"
                  onClick={handleClose}
                  className="flex-1 py-3 px-4 rounded-xl bg-accent-info hover:opacity-90 text-text-inverse text-xs font-bold text-center transition-colors shadow-2xs"
                >
                  Track Order Status
                </Link>
                <button
                  onClick={handleClose}
                  className="flex-1 py-3 px-4 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-default text-text-primary text-xs font-bold text-center transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Stepper */}
              <div className="flex items-center justify-between mb-4 relative max-w-xs mx-auto">
                <div className="absolute top-1/2 left-0 w-full h-[2px] bg-border-default -z-10 -translate-y-1/2" />
                <div
                  className={clsx(
                    "absolute top-1/2 left-0 h-[2px] bg-accent-info -z-10 -translate-y-1/2 transition-all duration-300",
                    step === 1 ? "w-1/2" : "w-full"
                  )}
                />

                <div className="flex flex-col items-center gap-1">
                  <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", step >= 1 ? "bg-accent-info text-text-inverse" : "bg-surface-secondary text-text-muted border border-border-default")}>
                    1
                  </div>
                  <span className="text-[11px] font-bold text-text-secondary">Shipping</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", step === 2 ? "bg-accent-info text-text-inverse" : "bg-surface-secondary text-text-muted border border-border-default")}>
                    2
                  </div>
                  <span className="text-[11px] font-bold text-text-secondary">Payment</span>
                </div>
              </div>

              {/* Step 1: Shipping Details */}
              {step === 1 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-text-primary pb-2 border-b border-border-subtle">
                    <MapPin className="text-text-info" size={18} />
                    <span>Delivery Address in Nepal</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-text-secondary">Full Recipient Name *</label>
                      <input
                        type="text"
                        required
                        value={address.fullName}
                        onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                        className="w-full bg-input-background border border-input-border rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none focus:border-focus-ring transition-all"
                        placeholder="e.g. Ramesh Shrestha"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-text-secondary">Mobile Phone (Nepal 10-Digit) *</label>
                      <input
                        type="tel"
                        required
                        pattern="[9][78][0-9]{8}"
                        value={address.phone}
                        onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                        className="w-full bg-input-background border border-input-border rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none focus:border-focus-ring transition-all"
                        placeholder="98XXXXXXXX"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-text-secondary">City / District *</label>
                      <input
                        type="text"
                        required
                        value={address.city}
                        onChange={(e) => setAddress({ ...address, city: e.target.value })}
                        className="w-full bg-input-background border border-input-border rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none focus:border-focus-ring transition-all"
                        placeholder="Kathmandu / Pokhara / Biratnagar"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-text-secondary">Street Address & Tole *</label>
                      <input
                        type="text"
                        required
                        value={address.street}
                        onChange={(e) => setAddress({ ...address, street: e.target.value })}
                        className="w-full bg-input-background border border-input-border rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none focus:border-focus-ring transition-all"
                        placeholder="Ward No., Tole, House / Building Name"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-text-secondary">Nearby Landmark (Optional)</label>
                      <input
                        type="text"
                        value={address.landmark}
                        onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                        className="w-full bg-input-background border border-input-border rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-placeholder-text focus:outline-none focus:border-focus-ring transition-all"
                        placeholder="Near Temple, Chowk, or School"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-text-secondary">Delivery Information</label>
                      <div className="p-3 bg-surface-info-soft border border-border-default rounded-xl text-xs text-text-primary flex items-center justify-between">
                        <span>Standard Nepal Delivery</span>
                        <span className="font-bold text-text-info">Rs. 50</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setStep(2)}
                    disabled={!address.fullName || !address.phone || !address.city || !address.street}
                    className="w-full mt-4 py-3 btn-primary-orange rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <span>Proceed to Payment</span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Step 2: Payment & Order Summary */}
              {step === 2 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Select Payment Method in Nepal */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-text-primary uppercase tracking-wider">
                      Select Payment Method in Nepal
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        aria-pressed={paymentMethod === "COD"}
                        onClick={() => setPaymentMethod("COD")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "COD"
                            ? "bg-surface-info-soft border-accent-info text-text-info ring-1 ring-accent-info shadow-2xs"
                            : "bg-surface-secondary border-border-default text-text-primary hover:bg-surface-elevated"
                        )}
                      >
                        <span className="text-xs font-bold">Cash on Delivery{paymentMethod === "COD" ? " ✓" : ""}</span>
                        <span className="text-[11px] text-text-secondary">Pay when parcel arrives</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={paymentMethod === "ESEWA"}
                        onClick={() => setPaymentMethod("ESEWA")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "ESEWA"
                            ? "bg-surface-success-soft border-accent-success text-text-success ring-1 ring-accent-success shadow-2xs"
                            : "bg-surface-secondary border-border-default text-text-primary hover:bg-surface-elevated"
                        )}
                      >
                        <span className="text-xs font-bold">eSewa Wallet{paymentMethod === "ESEWA" ? " ✓" : ""}</span>
                        <span className="text-[11px] text-text-secondary">Instant digital payment</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={paymentMethod === "KHALTI"}
                        onClick={() => setPaymentMethod("KHALTI")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "KHALTI"
                            ? "bg-surface-accent-soft border-accent-primary text-text-accent ring-1 ring-accent-primary shadow-2xs"
                            : "bg-surface-secondary border-border-default text-text-primary hover:bg-surface-elevated"
                        )}
                      >
                        <span className="text-xs font-bold">Khalti Wallet{paymentMethod === "KHALTI" ? " ✓" : ""}</span>
                        <span className="text-[11px] text-text-secondary">Khalti wallet / e-banking</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={paymentMethod === "FONEPAY"}
                        onClick={() => setPaymentMethod("FONEPAY")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "FONEPAY"
                            ? "bg-surface-info-soft border-accent-info text-text-info ring-1 ring-accent-info shadow-2xs"
                            : "bg-surface-secondary border-border-default text-text-primary hover:bg-surface-elevated"
                        )}
                      >
                        <span className="text-xs font-bold">Fonepay / Cards{paymentMethod === "FONEPAY" ? " ✓" : ""}</span>
                        <span className="text-[11px] text-text-secondary">Scan QR or Visa/Mastercard</span>
                      </button>
                    </div>
                  </div>

                  {/* Order Review List */}
                  <div className="bg-surface-secondary border border-border-default rounded-xl p-3.5 space-y-2 max-h-40 overflow-y-auto">
                    {items.map((item) => (
                      <div key={item.product.id} className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span className="font-bold text-text-info">{item.quantity}x</span>
                          <span className="text-text-secondary truncate">{item.product.name}</span>
                        </div>
                        <span className="font-semibold text-text-primary shrink-0">
                          Rs. {(item.product.basePrice * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Cost Summary */}
                  <div className="space-y-1.5 pt-2 border-t border-border-subtle text-xs">
                    <div className="flex justify-between text-text-secondary">
                      <span>Subtotal</span>
                      <span className="font-semibold text-text-primary">Rs. {getTotal().toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-text-secondary">
                      <span>Platform Charge</span>
                      <span className="font-semibold text-text-primary">Rs. {platformFee}</span>
                    </div>
                    <div className="flex justify-between text-text-secondary">
                      <span>Delivery (Standard)</span>
                      <span className="font-semibold text-text-primary">Rs. {deliveryFee}</span>
                    </div>
                    <div className="flex justify-between items-baseline pt-2 border-t border-border-default text-sm font-bold text-text-primary">
                      <div>
                        <span>Total Amount Payable</span>
                        <span className="block text-[11px] font-normal text-text-muted">All taxes included</span>
                      </div>
                      <span className="text-xl text-text-accent">Rs. {grandTotal.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    {submitError && (
                      <p role="alert" className="absolute left-6 right-6 -mt-9 text-xs font-semibold text-text-danger">
                        {submitError}
                      </p>
                    )}
                    <button
                      onClick={() => setStep(1)}
                      className="px-5 py-3 bg-surface-secondary hover:bg-surface-elevated border border-border-default text-text-primary rounded-xl text-xs font-bold transition-all"
                    >
                      Back
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={isSubmitting || !token}
                      className="flex-1 py-3.5 btn-primary-orange rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-1.5"
                    >
                      <span>{isSubmitting ? "Placing order…" : `Confirm Order (${paymentMethod === "COD" ? "Cash on Delivery" : paymentMethod})`}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
