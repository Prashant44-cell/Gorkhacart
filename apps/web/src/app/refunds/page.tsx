import React from "react";
import Link from "next/link";
import { RotateCcw, Clock, CheckCircle2, XCircle, DollarSign, PackageCheck, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Return & Refund Policy | Gorkhacart Nepal",
  description: "7-Day Return and Refund Policy of Gorkhacart Nepal under the Consumer Protection Act, 2075.",
};

export default function RefundPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl space-y-8 text-text-secondary">
      {/* Header */}
      <div className="border-b border-border-default pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-surface-success-soft text-text-success border border-border-default">
          <RotateCcw size={14} aria-hidden="true" /> Consumer Protection
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          7-Day Return & Refund Policy
        </h1>
        <p className="text-sm text-text-muted">
          Statutory Consumer Rights Under Nepal Consumer Protection Act, 2075 (Section 20)
        </p>
      </div>

      {/* Assurance Card */}
      <div className="p-5 rounded-2xl bg-surface-success-soft border border-border-default flex items-start gap-3">
        <CheckCircle2 className="text-text-success mt-0.5 shrink-0" size={20} aria-hidden="true" />
        <div className="text-xs sm:text-sm text-text-primary leading-relaxed">
          At Gorkhacart, we prioritize your peace of mind. Every product purchased through our platform is backed by our <strong>7-Day Easy Return Guarantee</strong>. If your order arrives damaged, defective, or not as described, we will collect it and issue a full refund without hassle.
        </div>
      </div>

      {/* 3 Step Process */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-text-primary">How Returns Work (3 Simple Steps)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-surface-primary rounded-2xl border border-border-default shadow-2xs space-y-2">
            <div className="w-8 h-8 rounded-full bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center font-bold text-xs">
              1
            </div>
            <p className="font-bold text-text-primary text-sm">Request Return</p>
            <p className="text-xs text-text-secondary">
              Within 7 calendar days of delivery, go to your Profile or call +977-1-4455667 with your Order ID and photo of the issue.
            </p>
          </div>

          <div className="p-4 bg-surface-primary rounded-2xl border border-border-default shadow-2xs space-y-2">
            <div className="w-8 h-8 rounded-full bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center font-bold text-xs">
              2
            </div>
            <p className="font-bold text-text-primary text-sm">Courier Pickup</p>
            <p className="text-xs text-text-secondary">
              Our courier team will pick up the item from your doorstep in original packaging with tags attached.
            </p>
          </div>

          <div className="p-4 bg-surface-primary rounded-2xl border border-border-default shadow-2xs space-y-2">
            <div className="w-8 h-8 rounded-full bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center font-bold text-xs">
              3
            </div>
            <p className="font-bold text-text-primary text-sm">Full Refund</p>
            <p className="text-xs text-text-secondary">
              Upon quality check (within 48 hours), your refund is immediately transferred to your eSewa, Khalti, or bank account.
            </p>
          </div>
        </div>
      </div>

      {/* Main Policy Details */}
      <div className="space-y-8 text-sm leading-relaxed divide-y divide-border-subtle">
        {/* 1. Eligible Reasons */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            1. Conditions Eligible for Return
          </h2>
          <p>You may request a return within 7 calendar days of delivery if:</p>
          <ul className="list-disc pl-5 space-y-1 text-text-secondary">
            <li><strong className="text-text-primary">Defective or Damaged:</strong> The product arrived non-functional, broken, torn, or damaged during transit.</li>
            <li><strong className="text-text-primary">Wrong Item Received:</strong> The product received differs in model, size, color, or specifications from what was ordered.</li>
            <li><strong className="text-text-primary">Missing Parts or Accessories:</strong> Parts, user manual, or essential accessories indicated on the listing are missing.</li>
            <li><strong className="text-text-primary">Misleading or Incorrect Description:</strong> The delivered item substantially does not match the product information provided by the seller.</li>
          </ul>
        </section>

        {/* 2. Non-Returnable Items */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            2. Non-Returnable Items
          </h2>
          <p>
            For health, safety, and hygiene regulations under Nepali law, the following categories cannot be returned unless delivered damaged or expired:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-text-secondary">
            <li>Perishable foods, dairy, and fresh produce.</li>
            <li>Innerwear, swimwear, earrings, and personal grooming appliances once opened or unsealed.</li>
            <li>Customized, tailored, or personalized handmade goods made to custom specifications.</li>
            <li>Software, digital game codes, or gift vouchers once redeemed.</li>
          </ul>
        </section>

        {/* 3. Refund Methods & Timelines */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            3. Refund Methods and Processing Times
          </h2>
          <p>
            Once our inspection team verifies the returned package:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border border-border-default bg-surface-primary rounded-xl overflow-hidden">
              <thead className="bg-surface-secondary border-b border-border-default text-text-primary">
                <tr>
                  <th className="p-3">Payment Method Used</th>
                  <th className="p-3">Refund Destination</th>
                  <th className="p-3">Processing Timeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-text-secondary">
                <tr>
                  <td className="p-3 font-semibold text-text-primary">Cash on Delivery (COD)</td>
                  <td className="p-3">eSewa, Khalti, or Direct Bank Transfer</td>
                  <td className="p-3 text-text-success font-medium">3 to 5 business days</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-text-primary">eSewa Digital Wallet</td>
                  <td className="p-3">eSewa Account</td>
                  <td className="p-3 text-text-success font-medium">24 to 48 hours</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-text-primary">Khalti Digital Wallet</td>
                  <td className="p-3">Khalti Account</td>
                  <td className="p-3 text-text-success font-medium">24 to 48 hours</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-text-primary">Debit / Credit Card (Nepal)</td>
                  <td className="p-3">Issuing Bank Account</td>
                  <td className="p-3 text-text-success font-medium">5 to 7 business days</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Replacement Alternative */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            4. Product Replacements
          </h2>
          <p>
            If you prefer a replacement rather than a refund, you may choose to have a fresh unit dispatched to you at no extra shipping cost, provided the seller has replacement stock available.
          </p>
        </section>

        {/* 5. Contact Support */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            5. Start a Return Today
          </h2>
          <p>Need to return an item? Our Kathmandu support team is here to assist:</p>
          <div className="p-4 bg-surface-secondary rounded-xl border border-border-default text-xs sm:text-sm text-text-primary space-y-1">
            <p><strong>Hotline:</strong> +977-1-4455667 / +977-1-4455668</p>
            <p><strong>Email:</strong> support@gorkhakart.com</p>
            <p><strong>Support Desk:</strong> Putalisadak, Ward No. 28, Kathmandu, Nepal</p>
            <p><strong>Service Hours:</strong> 9:00 AM – 8:00 PM (Sunday to Friday)</p>
          </div>
        </section>
      </div>

      {/* Footer Navigation */}
      <div className="pt-6 border-t border-border-default flex flex-wrap gap-4 text-xs font-semibold text-text-secondary">
        <Link href="/privacy" className="hover:text-text-info">Privacy Policy</Link>
        <span>•</span>
        <Link href="/terms" className="hover:text-text-info">Terms & Conditions</Link>
        <span>•</span>
        <Link href="/cookies" className="hover:text-text-info">Cookies Policy</Link>
        <span>•</span>
        <Link href="/accessibility" className="hover:text-text-info">Accessibility Statement</Link>
      </div>
    </div>
  );
}
