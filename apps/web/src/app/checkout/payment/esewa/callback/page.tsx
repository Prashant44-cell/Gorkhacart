"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, ShoppingBag, ArrowRight } from "lucide-react";

export default function EsewaCallbackPage() {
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
        setErrorMsg(err.message || "Failed to reach verification endpoint.");
      });
  }, [searchParams]);

  return (
    <div className="container mx-auto px-4 py-16 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200 p-8 text-center space-y-6 shadow-sm">
        {verifying ? (
          <div className="space-y-4">
            <Loader2 size={40} className="animate-spin text-emerald-600 mx-auto" />
            <h1 className="text-xl font-extrabold text-gray-900">Verifying Digital Payment</h1>
            <p className="text-xs text-gray-500">
              Validating signature and payment receipt directly with eSewa servers...
            </p>
          </div>
        ) : success ? (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 size={36} />
            </div>
            <h1 className="text-2xl font-black text-gray-900">Payment Successful!</h1>
            <p className="text-xs text-gray-600">
              Your payment has been securely confirmed. Order #{orderNumber} is now being prepared for doorstep courier dispatch.
            </p>
            <div className="pt-4 flex flex-col gap-2">
              <Link
                href="/track-order"
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Track Your Order</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/catalog"
                className="w-full py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 font-semibold rounded-xl text-xs"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle size={36} />
            </div>
            <h1 className="text-xl font-extrabold text-gray-900">Payment Not Completed</h1>
            <p className="text-xs text-rose-700">{errorMsg}</p>
            <div className="pt-4 flex flex-col gap-2">
              <Link
                href="/checkout"
                className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Return to Checkout
              </Link>
              <Link
                href="/help"
                className="w-full py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 font-semibold rounded-xl text-xs"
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
