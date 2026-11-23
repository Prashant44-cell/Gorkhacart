import React from "react";
import Link from "next/link";
import { Scale, FileCheck, AlertTriangle, ShieldCheck, ShoppingBag, Truck } from "lucide-react";

export const metadata = {
  title: "Terms and Conditions | Gorkhacart Nepal",
  description: "Terms and Conditions for using Gorkhacart Nepal e-commerce platform in compliance with Nepal consumer protection and electronic commerce laws.",
};

export default function TermsAndConditionsPage() {
  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl space-y-8 text-gray-800">
      {/* Header */}
      <div className="border-b border-gray-200 pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
          <Scale size={14} /> Legal Agreement
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Terms & Conditions of Service
        </h1>
        <p className="text-sm text-gray-500">
          Effective Date: January 1, 2026 | Last Updated: October 31, 2026
        </p>
      </div>

      {/* Intro Warning Card */}
      <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-start gap-3">
        <AlertTriangle className="text-amber-600 mt-0.5 shrink-0" size={20} />
        <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          Please read these Terms and Conditions carefully before accessing or using Gorkhacart. By browsing, creating an account, or placing an order, you agree to be bound by these terms under the laws of Nepal, including the <strong>Electronic Transactions Act, 2063</strong> and the <strong>Consumer Protection Act, 2075</strong>.
        </div>
      </div>

      {/* Main Sections */}
      <div className="space-y-8 text-sm leading-relaxed divide-y divide-gray-100">
        {/* 1. About the Platform */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            1. Platform Role & Marketplace Model
          </h2>
          <p>
            Gorkhacart is an online multi-vendor marketplace operated by <strong>Gorkhacart Nepal Private Limited</strong>, registered under the Office of the Company Registrar, Government of Nepal (Registration No. 312890/080/081, PAN: 609845123), with its registered office in Putalisadak, Ward No. 28, Kathmandu, Nepal.
          </p>
          <p>
            Gorkhacart operates as a technology intermediary platform connecting verified independent Nepali sellers, artisans, and distributors (&quot;Sellers&quot;) with shoppers (&quot;Buyers&quot;). Except where specifically identified as sold directly by Gorkhacart, goods displayed on the marketplace are offered, sold, and fulfilled by independent sellers.
          </p>
        </section>

        {/* 2. User Eligibility and Accounts */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            2. Eligibility & Account Security
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-gray-700">
            <li>You must be at least 18 years old or possess legal parental/guardian consent to enter into binding contracts under Nepali law.</li>
            <li>You agree to provide true, current, and complete information during registration and order checkout.</li>
            <li>You are responsible for keeping your login credentials confidential. Notify us immediately at support@gorkhakart.com if you suspect unauthorized access.</li>
          </ul>
        </section>

        {/* 3. Pricing, Orders, and Payment */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            3. Pricing, Orders & Payment Terms
          </h2>
          <p>
            All prices on Gorkhacart are listed in <strong>Nepalese Rupees (NPR)</strong>. In accordance with Section 19 of the Consumer Protection Act 2075:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-gray-700">
            <li>All product prices displayed to buyers are inclusive of applicable taxes unless explicitly noted.</li>
            <li>The total order amount displayed at checkout before payment confirmation is the complete final price payable.</li>
            <li>We accept Cash on Delivery (COD) across supported delivery routes in Nepal, as well as digital payments via licensed Nepali payment gateways (eSewa, Khalti, Fonepay QR, and domestic cards).</li>
            <li>Placing an order constitutes an offer to purchase. Gorkhacart and the participating seller reserve the right to cancel an order in cases of stock exhaustion, typographical pricing errors, or undeliverable addresses.</li>
          </ul>
        </section>

        {/* 4. Delivery & Risk of Loss */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            4. Shipping & Delivery
          </h2>
          <p>
            Deliveries are handled via authorized courier and transport services across Nepal. Delivery timeframes (typically 1-2 business days within Kathmandu Valley, and 3-5 business days outside the valley) are estimates and may vary due to weather, road conditions, or public holidays.
          </p>
          <p>
            Risk of loss and title for items pass to you upon delivery and physical handover at your specified delivery address.
          </p>
        </section>

        {/* 5. 7-Day Return and Refund Rights */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            5. Returns, Refunds & Consumer Rights
          </h2>
          <p>
            In compliance with Section 20 of the Consumer Protection Act, 2075, customers have the statutory right to return goods that are defective, damaged, or not as described within <strong>7 calendar days</strong> of receiving delivery.
          </p>
          <p>
            For conditions, procedures, and timelines, please read our complete <Link href="/refunds" className="text-sky-600 underline font-medium">Return & Refund Policy</Link>, which forms an integral part of these terms.
          </p>
        </section>

        {/* 6. Prohibited Activities and Goods */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            6. Prohibited Goods and Activities
          </h2>
          <p>
            You agree not to use Gorkhacart for any unlawful activity. Sellers are strictly prohibited from listing, and buyers from attempting to purchase:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-gray-700">
            <li>Counterfeit, pirated, or replica goods violating trademark or copyright laws.</li>
            <li>Narcotics, prescription-only drugs without proper license, or controlled substances under the Narcotic Drugs Control Act of Nepal.</li>
            <li>Weapons, explosives, hazardous chemicals, or fireworks.</li>
            <li>Any materials infringing intellectual property or promoting hate speech and obscenity.</li>
          </ul>
          <p>
            Violation results in immediate account termination and reporting to the Nepal Police Cyber Bureau and Department of Commerce.
          </p>
        </section>

        {/* 7. Seller Intellectual Property & DMCA Policy */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            7. Intellectual Property & Copyright Claims
          </h2>
          <p>
            All content, layout, design, and graphics created by Gorkhacart are the exclusive property of Gorkhacart Nepal Pvt. Ltd.
          </p>
          <p>
            Sellers explicitly warrant that all product descriptions, brand names, and photos they upload belong to them or are used with proper authorization. If you believe your copyrighted work or trademark has been infringed by a seller on our platform, submit a formal notice to <span className="font-semibold text-gray-900">copyright@gorkhakart.com</span> with:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-gray-700">
            <li>Description of the copyrighted work and proof of ownership.</li>
            <li>Specific URL of the infringing listing on Gorkhacart.</li>
            <li>Your legal name, address, and contact details in Nepal.</li>
          </ul>
          <p>
            We take down confirmed infringing listings within 48 business hours.
          </p>
        </section>

        {/* 8. Limitation of Liability */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            8. Limitation of Liability
          </h2>
          <p>
            To the maximum extent permitted by applicable law in Nepal, Gorkhacart provides the platform on an &quot;as is&quot; and &quot;as available&quot; basis. We are not liable for indirect, incidental, or consequential damages resulting from product defects where the item was sold by an independent third-party merchant, provided Gorkhacart promptly facilitates dispute resolution and returns under our statutory obligations.
          </p>
        </section>

        {/* 9. Governing Law and Jurisdiction */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            9. Governing Law & Dispute Resolution
          </h2>
          <p>
            These Terms are governed by and construed in accordance with the <strong>laws of Nepal</strong>. Any dispute, claim, or controversy arising out of or relating to your use of Gorkhacart shall be subject to the exclusive jurisdiction of the competent Courts of Kathmandu, Nepal, or the Consumer Dispute forums under the Department of Commerce, Supplies and Consumer Protection.
          </p>
        </section>

        {/* 10. Contact Us */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            10. Legal Contact Information
          </h2>
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-xs sm:text-sm space-y-1">
            <p><strong>Gorkhacart Nepal Private Limited</strong></p>
            <p><strong>Corporate Affairs & Legal Desk</strong></p>
            <p>Putalisadak, Ward No. 28, Kathmandu, Nepal</p>
            <p>Email: legal@gorkhakart.com | Hotline: +977-1-4455667</p>
          </div>
        </section>
      </div>

      {/* Footer Navigation */}
      <div className="pt-6 border-t border-gray-200 flex flex-wrap gap-4 text-xs font-semibold text-gray-600">
        <Link href="/privacy" className="hover:text-sky-600">Privacy Policy</Link>
        <span>•</span>
        <Link href="/refunds" className="hover:text-sky-600">Return & Refund Policy</Link>
        <span>•</span>
        <Link href="/cookies" className="hover:text-sky-600">Cookies Policy</Link>
        <span>•</span>
        <Link href="/accessibility" className="hover:text-sky-600">Accessibility Statement</Link>
      </div>
    </div>
  );
}
