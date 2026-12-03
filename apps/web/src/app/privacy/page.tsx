import React from "react";
import Link from "next/link";
import { Shield, Lock, Eye, FileText, UserCheck, AlertCircle, RefreshCw } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Gorkhacart Nepal",
  description: "Privacy Policy of Gorkhacart Nepal Private Limited in compliance with The Privacy Act, 2075 (2018) and digital consumer data protection principles.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl space-y-8 text-text-secondary">
      {/* Header */}
      <div className="border-b border-border-default pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-surface-info-soft text-text-info border border-border-default">
          <Shield size={14} aria-hidden="true" /> Legal & Data Protection
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          Privacy Policy
        </h1>
        <p className="text-sm text-text-muted">
          Effective Date: January 1, 2026 | Last Updated: October 31, 2026
        </p>
      </div>

      {/* Overview Card */}
      <div className="p-5 rounded-2xl bg-surface-info-soft border border-border-default flex items-start gap-3">
        <Lock className="text-text-info mt-0.5 shrink-0" size={20} aria-hidden="true" />
        <div className="text-xs sm:text-sm text-text-primary leading-relaxed">
          <strong>Gorkhacart Nepal Private Limited</strong> (&quot;Gorkhacart&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) is committed to safeguarding your personal data in full compliance with <strong>The Privacy Act, 2075 (2018)</strong> and the <strong>Individual Privacy Regulation, 2077</strong> of Nepal. We collect only what is strictly required to fulfill your orders. We do not sell your personal data.
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-8 text-sm leading-relaxed divide-y divide-border-subtle">
        {/* 1. Entity Information */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            1. Data Controller Information
          </h2>
          <p>
            The legal entity responsible for the collection and processing of your personal data is:
          </p>
          <div className="p-4 bg-surface-secondary rounded-xl border border-border-default space-y-1 text-xs sm:text-sm text-text-primary">
            <p><strong>Entity Name:</strong> Gorkhacart Nepal Private Limited</p>
            <p><strong>Registration Number:</strong> 312890/080/081 (Office of the Company Registrar, Nepal)</p>
            <p><strong>PAN:</strong> 609845123</p>
            <p><strong>Registered Physical Address:</strong> Putalisadak, Ward No. 28, Kathmandu, Bagmati Province, Nepal</p>
            <p><strong>Grievance & Privacy Officer Email:</strong> privacy@gorkhakart.com</p>
            <p><strong>Customer Hotline:</strong> +977-1-4455667</p>
          </div>
        </section>

        {/* 2. Personal Data We Collect */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            2. Personal Data We Collect
          </h2>
          <p>
            We adhere strictly to the principle of <strong>Data Minimization</strong>. We collect only personal data necessary to provide you with online shopping and delivery services:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-text-secondary">
            <li><strong className="text-text-primary">Account & Identification:</strong> Full name, email address, contact phone number, and encrypted password.</li>
            <li><strong className="text-text-primary">Delivery Information:</strong> Physical delivery address, landmark, city, district, and recipient contact number for courier handover.</li>
            <li><strong className="text-text-primary">Transaction & Order History:</strong> Products purchased, order amounts, chosen payment method, invoice details, and courier tracking history.</li>
            <li><strong className="text-text-primary">Seller Information (For Merchants):</strong> Registered business name, business PAN/VAT certificate, physical store location, and payout bank account details.</li>
            <li><strong className="text-text-primary">Customer Support Records:</strong> Communications, return requests, and feedback submitted to our customer care team.</li>
          </ul>
          <p className="text-xs text-text-muted italic">
            * Note on Financial Data: Gorkhacart does NOT store your debit/credit card numbers or digital wallet passwords. All online payments are handled securely through licensed Payment Service Providers (eSewa, Khalti, Fonepay) regulated by Nepal Rastra Bank.
          </p>
        </section>

        {/* 3. Purpose of Data Processing */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            3. Purpose and Legal Basis for Processing
          </h2>
          <p>
            Your information is used strictly for legitimate commercial and legal purposes:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="p-3.5 bg-surface-secondary rounded-xl border border-border-default">
              <strong className="text-text-primary block mb-1">Order Fulfillment</strong>
              Processing transactions, dispatching parcels to couriers, and delivering to your doorstep across Nepal.
            </div>
            <div className="p-3.5 bg-surface-secondary rounded-xl border border-border-default">
              <strong className="text-text-primary block mb-1">Customer Communications</strong>
              Sending SMS or email notifications regarding order confirmation, shipment dispatch, and delivery status.
            </div>
            <div className="p-3.5 bg-surface-secondary rounded-xl border border-border-default">
              <strong className="text-text-primary block mb-1">Legal & Tax Compliance</strong>
              Complying with VAT invoicing, the Consumer Protection Act 2075, and commercial accounting regulations in Nepal.
            </div>
            <div className="p-3.5 bg-surface-secondary rounded-xl border border-border-default">
              <strong className="text-text-primary block mb-1">Fraud Prevention</strong>
              Preventing identity theft, bogus Cash on Delivery orders, and unauthorized merchant actions.
            </div>
          </div>
        </section>

        {/* 4. Disclosure to Third Parties */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            4. Third-Party Disclosures
          </h2>
          <p>
            We do not sell, rent, or trade your personal information. We share limited data strictly on a need-to-know basis with:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-text-secondary">
            <li><strong className="text-text-primary">Logistics and Courier Partners:</strong> Only your name, shipping address, and phone number are shared with domestic logistics providers (such as Nepal Post, private courier services) for package delivery.</li>
            <li><strong className="text-text-primary">Marketplace Sellers:</strong> Sellers receive order item details and shipping address to pack and fulfill your specific order.</li>
            <li><strong className="text-text-primary">Payment Gateways:</strong> Licensed Nepal Rastra Bank payment partners (eSewa, Khalti, Fonepay) for real-time payment authentication.</li>
            <li><strong className="text-text-primary">Law Enforcement & Government Authorities:</strong> When formally mandated by a written warrant or court order under the laws of Nepal.</li>
          </ul>
        </section>

        {/* 5. User Rights Under Nepal Privacy Act */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            5. Your Rights (The Privacy Act, 2075)
          </h2>
          <p>
            Under Section 10 through 17 of The Privacy Act, 2075 of Nepal, you have explicit rights concerning your personal information:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-text-secondary">
            <li><strong className="text-text-primary">Right to Access:</strong> You may review the personal data stored in your Gorkhacart account at any time via your <Link href="/profile" className="text-text-info underline">Profile</Link>.</li>
            <li><strong className="text-text-primary">Right to Rectification:</strong> You may update or correct inaccurate details in your account settings.</li>
            <li><strong className="text-text-primary">Right to Erasure (Delete on Request):</strong> You have the right to request deletion of your account and personal data. You can initiate this from your account profile or by emailing privacy@gorkhakart.com.</li>
            <li><strong className="text-text-primary">Right to Withdraw Consent:</strong> You may opt-out of promotional marketing emails or push notices at any time.</li>
          </ul>
        </section>

        {/* 6. Data Retention */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            6. Data Retention Policy
          </h2>
          <p>
            We retain personal information only as long as necessary to provide services and comply with statutory tax and accounting retention requirements under Nepal law (typically 5 to 7 years for purchase tax invoices). When an account deletion is requested, all personal identifiable data not required by tax laws is permanently scrubbed or anonymized within 30 days.
          </p>
        </section>

        {/* 7. Cookies & Tracking */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            7. Cookies & Tracking Technologies
          </h2>
          <p>
            We use strictly essential local storage and session cookies to maintain your shopping cart, login session, and language preference. We do not use third-party behavioral trackers or sell ad profiling data. For full details, please review our <Link href="/cookies" className="text-text-info underline">Cookies Policy</Link>.
          </p>
        </section>

        {/* 8. Contact & Grievance Redressal */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            8. Grievance Redressal Officer
          </h2>
          <p>
            If you have questions, concerns, or complaints regarding how your personal information is handled, you may contact our designated Privacy & Data Grievance Officer:
          </p>
          <div className="p-4 bg-surface-secondary rounded-xl border border-border-default text-xs sm:text-sm text-text-primary space-y-1">
            <p><strong>Designation:</strong> Data Protection & Grievance Officer</p>
            <p><strong>Department:</strong> Legal & Compliance, Gorkhacart Nepal Pvt. Ltd.</p>
            <p><strong>Email:</strong> privacy@gorkhakart.com</p>
            <p><strong>Physical Address:</strong> Putalisadak, Ward No. 28, Kathmandu 44600, Nepal</p>
            <p><strong>Response Turnaround:</strong> Within 3 business days</p>
          </div>
        </section>
      </div>

      {/* Footer Navigation */}
      <div className="pt-6 border-t border-border-default flex flex-wrap gap-4 text-xs font-semibold text-text-secondary">
        <Link href="/terms" className="hover:text-text-info">Terms & Conditions</Link>
        <span>•</span>
        <Link href="/refunds" className="hover:text-text-info">Return & Refund Policy</Link>
        <span>•</span>
        <Link href="/cookies" className="hover:text-text-info">Cookies Policy</Link>
        <span>•</span>
        <Link href="/accessibility" className="hover:text-text-info">Accessibility Statement</Link>
      </div>
    </div>
  );
}
