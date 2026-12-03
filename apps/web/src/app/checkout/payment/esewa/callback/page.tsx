"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, ShoppingBag, ArrowRight } from "lucide-react";
import { TextScramble } from "@/components/ui/TextScramble";

function EsewaCallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [orderNumber, setOrderNumber] = useState("");

  useEffect(() => {
    const data = searchParams.get("data");
    const status = searchParams.get("status");

    if (status === "failure" || !data) {
      setVerifying(false);
      setSuccess(false);
      setErrorMsg("Payment was cancelled or rejected by eSewa. Your order remains pending.");
      return;
    }

    // Server-to-server verification
    fetch("/api/checkout/payment/esewa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ encodedData: data }),
    })
      .then((res) => res.json())
      .then((payload) => {
        setVerifying(false);
        if (payload.success) {
          setSuccess(true);
          setOrderNumber(payload.data?.orderNumber || "");
        } else {
          setSuccess(false);
          setErrorMsg(payload.error || "Payment verification failed.");
        }
      })
      .catch((err) => {
        setVerifying(false);
        setSuccess(false);
        setErrorMsg("Failed to reach the payment verification service. Please try again shortly.");
      });
  }, [searchParams]);

  return (
    <div className="container mx-auto px-4 py-16 flex items-center justify-center">
      <div className="max-w-md w-full bg-surface-primary rounded-3xl border border-border-default p-8 text-center space-y-6 shadow-sm">
        {verifying ? (
          <div className="space-y-4">
            <Loader2 size={40} className="animate-spin text-text-success mx-auto" aria-hidden="true" />
            <h1 className="text-xl font-extrabold text-text-primary">Verifying Digital Payment</h1>
            <p className="text-xs text-text-secondary">
              Validating signature and payment receipt directly with eSewa servers...
            </p>
          </div>
        ) : success ? (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-surface-success-soft text-text-success border border-border-default rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 size={36} aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-black text-text-primary">Payment Successful!</h1>
            <p className="text-xs text-text-secondary">
              Your payment has been securely confirmed. Order <TextScramble prefix="#" text={orderNumber} className="font-mono font-bold text-text-primary" /> is now being prepared for doorstep courier dispatch.
            </p>
            <div className="pt-4 flex flex-col gap-2">
              <Link
                href="/track-order"
                className="w-full py-3 bg-accent-info hover:opacity-90 text-text-inverse font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Track Your Order</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                href="/catalog"
                className="w-full py-2.5 bg-surface-secondary hover:bg-surface-elevated border border-border-default text-text-primary font-semibold rounded-xl text-xs"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-surface-danger-soft text-text-danger border border-border-default rounded-full flex items-center justify-center mx-auto">
              <AlertCircle size={36} aria-hidden="true" />
            </div>
            <h1 className="text-xl font-extrabold text-text-primary">Payment Not Completed</h1>
            <p className="text-xs text-text-danger">{errorMsg}</p>
            <div className="pt-4 flex flex-col gap-2">
              <Link
                href="/checkout"
                className="w-full py-3 btn-primary-orange font-bold rounded-xl text-xs shadow-xs"
              >
                Return to Checkout
              </Link>
              <Link
                href="/help"
                className="w-full py-2.5 bg-surface-secondary hover:bg-surface-elevated border border-border-default text-text-primary font-semibold rounded-xl text-xs"
              >
                Contact Customer Support
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function EsewaCallbackPage() {
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-16 text-center text-sm text-text-secondary">Loading payment verification…</div>}>
      <EsewaCallbackContent />
    </Suspense>
  );
}
