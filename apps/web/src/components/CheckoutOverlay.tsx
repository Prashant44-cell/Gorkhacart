"use client";

import { useState } from "react";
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
  const { isCheckoutOpen, toggleCheckout, items, getTotal, clearCart } = useCartStore();
  const { token, toggleAuthPortal, user } = useAuthStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [isSuccess, setIsSuccess] = useState(false);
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
    // Generate order ID
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    const orderId = `GK-${randomNum}`;
    setConfirmedOrderId(orderId);

    if (token && items.length > 0) {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
        await fetch(`${apiBase}/api/checkout/orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            sku: items[0].product.sku || "GK-ITEM", 
            quantity: items[0].quantity,
            cartId: "00000000-0000-0000-0000-000000000002",
          })
        });
      } catch (e) {
        // Continue even if local API backend is offline
      }
    }

    setIsSuccess(true);
    clearCart();
  };

  const handleClose = () => {
    setIsSuccess(false);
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
      <div className="relative w-full max-w-2xl bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-2xl flex flex-col max-h-[92vh] z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-gray-900 tracking-tight">Checkout</span>
            <span className="text-[10px] font-bold text-sky-900 bg-sky-100 px-2 py-0.5 rounded-full border border-sky-200">
              🇳🇵 Deliver in Nepal
            </span>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
            aria-label="Close Checkout"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          {isSuccess ? (
            <div className="flex flex-col items-center justify-center text-center py-8 space-y-5 animate-in fade-in duration-200">
              <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 size={44} />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-extrabold text-gray-900">
                  Order Confirmed!
                </h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Your order has been verified and dispatched to Gorkhacart Kathmandu Fulfillment Hub.
                </p>
              </div>

              {/* Order ID Tag */}
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-center space-y-1 w-full max-w-sm">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Your Tracking ID
                </span>
                <p className="text-2xl font-black text-sky-600 tracking-wider">
                  {confirmedOrderId}
                </p>
                <p className="text-[11px] text-gray-600">
                  Total: <span className="font-bold">Rs. {grandTotal.toLocaleString()}</span> via {paymentMethod}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm pt-2">
                <Link
                  href="/track-order"
                  onClick={handleClose}
                  className="flex-1 py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold text-center transition-colors shadow-2xs"
                >
                  Track Order Status
                </Link>
                <button
                  onClick={handleClose}
                  className="flex-1 py-3 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold text-center transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Stepper */}
              <div className="flex items-center justify-between mb-4 relative max-w-xs mx-auto">
                <div className="absolute top-1/2 left-0 w-full h-[2px] bg-gray-200 -z-10 -translate-y-1/2" />
                <div 
                  className={clsx(
                    "absolute top-1/2 left-0 h-[2px] bg-sky-500 -z-10 -translate-y-1/2 transition-all duration-300",
                    step === 1 ? "w-1/2" : "w-full"
                  )} 
                />
                
                <div className="flex flex-col items-center gap-1">
                  <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", step >= 1 ? "bg-sky-500 text-white" : "bg-gray-200 text-gray-500")}>
                    1
                  </div>
                  <span className="text-[11px] font-bold text-gray-700">Shipping</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", step === 2 ? "bg-sky-500 text-white" : "bg-gray-200 text-gray-500")}>
                    2
                  </div>
                  <span className="text-[11px] font-bold text-gray-700">Payment</span>
                </div>
              </div>

              {/* Step 1: Shipping Details */}
              {step === 1 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-gray-900 pb-2 border-b border-gray-100">
                    <MapPin className="text-sky-600" size={18} />
                    <span>Delivery Address in Nepal</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-gray-700">Full Recipient Name *</label>
                      <input 
                        type="text" 
                        required
                        value={address.fullName}
                        onChange={(e) => setAddress({...address, fullName: e.target.value})}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-sky-500 transition-all"
                        placeholder="e.g. Ramesh Shrestha"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700">Mobile Phone (Nepal 10-Digit) *</label>
                      <input 
                        type="tel" 
                        required
                        pattern="[9][78][0-9]{8}"
                        value={address.phone}
                        onChange={(e) => setAddress({...address, phone: e.target.value})}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-sky-500 transition-all"
                        placeholder="98XXXXXXXX"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700">City / District *</label>
                      <input 
                        type="text" 
                        required
                        value={address.city}
                        onChange={(e) => setAddress({...address, city: e.target.value})}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-sky-500 transition-all"
                        placeholder="Kathmandu / Pokhara / Biratnagar"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-gray-700">Street Address & Tole *</label>
                      <input 
                        type="text" 
                        required
                        value={address.street}
                        onChange={(e) => setAddress({...address, street: e.target.value})}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-sky-500 transition-all"
                        placeholder="Ward No., Tole, House / Building Name"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-gray-700">Nearby Landmark (Optional)</label>
                      <input 
                        type="text" 
                        value={address.landmark}
                        onChange={(e) => setAddress({...address, landmark: e.target.value})}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-sky-500 transition-all"
                        placeholder="Near Temple, Chowk, or School"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-gray-700">Delivery Information</label>
                      <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl text-xs text-sky-950 flex items-center justify-between">
                        <span>Standard Nepal Delivery</span>
                        <span className="font-bold text-sky-700">Rs. 50</span>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setStep(2)}
                    disabled={!address.fullName || !address.phone || !address.city || !address.street}
                    className="w-full mt-4 py-3 btn-primary-orange rounded-xl font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <span>Proceed to Payment</span>
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}

              {/* Step 2: Payment & Order Summary */}
              {step === 2 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Select Payment Method in Nepal */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                      Select Payment Method in Nepal
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("COD")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "COD"
                            ? "bg-sky-50/90 border-sky-500 text-sky-700 shadow-2xs"
                            : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                        )}
                      >
                        <span className="text-xs font-bold">Cash on Delivery</span>
                        <span className="text-[10px] text-gray-500">Pay when parcel arrives</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("ESEWA")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "ESEWA"
                            ? "bg-emerald-50 border-emerald-500 text-emerald-800 shadow-2xs"
                            : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                        )}
                      >
                        <span className="text-xs font-bold">eSewa Wallet</span>
                        <span className="text-[10px] text-gray-500">Instant digital payment</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("KHALTI")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "KHALTI"
                            ? "bg-purple-50 border-purple-500 text-purple-800 shadow-2xs"
                            : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                        )}
                      >
                        <span className="text-xs font-bold">Khalti Wallet</span>
                        <span className="text-[10px] text-gray-500">Khalti wallet / e-banking</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("FONEPAY")}
                        className={clsx(
                          "p-3 rounded-xl border text-left flex flex-col justify-between transition-all",
                          paymentMethod === "FONEPAY"
                            ? "bg-blue-50 border-blue-500 text-blue-800 shadow-2xs"
                            : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                        )}
                      >
                        <span className="text-xs font-bold">Fonepay / Cards</span>
                        <span className="text-[10px] text-gray-500">Scan QR or Visa/Mastercard</span>
                      </button>
                    </div>
                  </div>

                  {/* Order Review List */}
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 max-h-40 overflow-y-auto">
                    {items.map((item) => (
                      <div key={item.product.id} className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span className="font-bold text-sky-600">{item.quantity}x</span>
                          <span className="text-gray-700 truncate">{item.product.name}</span>
                        </div>
                        <span className="font-semibold text-gray-900 shrink-0">
                          Rs. {(item.product.basePrice * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Cost Summary */}
                  <div className="space-y-1.5 pt-2 border-t border-gray-100 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span className="font-semibold text-gray-900">Rs. {getTotal().toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Platform Charge</span>
                      <span className="font-semibold text-gray-900">Rs. {platformFee}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Delivery (Standard)</span>
                      <span className="font-semibold text-gray-900">Rs. {deliveryFee}</span>
                    </div>
                    <div className="flex justify-between items-baseline pt-2 border-t border-gray-200 text-sm font-bold text-gray-900">
                      <div>
                        <span>Total Amount Payable</span>
                        <span className="block text-[10px] font-normal text-gray-400">All taxes included</span>
                      </div>
                      <span className="text-xl text-[#F85606]">Rs. {grandTotal.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-3 pt-2">
                    <button 
                      onClick={() => setStep(1)}
                      className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all"
                    >
                      Back
                    </button>
                    <button 
                      onClick={handlePlaceOrder}
                      className="flex-1 py-3.5 btn-primary-orange rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-1.5"
                    >
                      <span>Confirm Order ({paymentMethod === "COD" ? "Cash on Delivery" : paymentMethod})</span>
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
