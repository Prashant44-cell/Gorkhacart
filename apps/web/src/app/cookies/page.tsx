import React from "react";
import Link from "next/link";
import { Cookie, CheckCircle2, Shield, Settings, Sliders } from "lucide-react";

export const metadata = {
  title: "Cookies Policy | Gorkhacart Nepal",
  description: "Learn how Gorkhacart Nepal uses cookies and browser storage strictly to power your shopping experience without intrusive tracking.",
};

export default function CookiesPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl space-y-8 text-gray-800">
      {/* Header */}
      <div className="border-b border-gray-200 pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          <Cookie size={14} /> Transparency
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Cookies & Storage Policy
        </h1>
        <p className="text-sm text-gray-500">
          Last Updated: October 31, 2026 | Gorkhacart Nepal Pvt. Ltd.
        </p>
      </div>

      {/* Intro Box */}
      <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-start gap-3">
        <Shield className="text-amber-700 mt-0.5 shrink-0" size={20} />
        <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          Gorkhacart believes in complete privacy. We use minimal browser storage strictly to make shopping work smoothly (such as remembering items in your cart, language preference, and login status). <strong>We do not use invasive third-party tracking or sell your browsing history to advertising networks.</strong>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-8 text-sm leading-relaxed divide-y divide-gray-100">
        {/* 1. What are Cookies */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            1. What Are Cookies and Local Storage?
          </h2>
          <p>
            Cookies and browser local storage are small text files placed on your device (computer, smartphone, or tablet) when you visit a website. They allow the website to recognize your browser, maintain your active shopping cart between pages, and remember your display choices.
          </p>
        </section>

        {/* 2. Types of Cookies We Use */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            2. Categories of Storage We Use
          </h2>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-900 text-sm">Essential & Functional Storage</span>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-emerald-100 text-emerald-800 rounded-md">Always Active</span>
              </div>
              <p className="text-xs text-gray-600">
                These are strictly necessary to provide you with basic shopping features. Without these, core functions like checkout, adding items to your cart, language toggle (Nepali/English), and logging into your account cannot function.
              </p>
              <div className="pt-2 text-xs text-gray-500 font-mono space-y-0.5">
                <p>• <strong>cart-storage:</strong> Remembers products you have placed in your basket.</p>
                <p>• <strong>auth-session:</strong> Keeps you securely signed in to your account.</p>
                <p>• <strong>gorkhakart_lang:</strong> Remembers your language choice (Nepali or English).</p>
                <p>• <strong>gk_cookie_consent:</strong> Stores your cookie consent choice.</p>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-900 text-sm">Anonymous Analytics Storage</span>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-sky-100 text-sky-800 rounded-md">Consent Optional</span>
              </div>
              <p className="text-xs text-gray-600">
                Collects aggregated, anonymous visit counts to help our technical team improve page load speeds and search reliability across Nepal. It does not profile your identity or follow you across other websites.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Third-Party Tracking Notice */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            3. No Invasive Third-Party Advertising
          </h2>
          <p>
            Unlike many commercial websites, Gorkhacart does <strong>NOT</strong> embed third-party advertising tracking networks (such as Meta Pixel or cross-site tracking pixels) that monitor your activity across the internet. Your shopping habits on Gorkhacart remain private to you.
          </p>
        </section>

        {/* 4. Managing and Clearing Cookies */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            4. How to Manage or Clear Cookies
          </h2>
          <p>
            You can control or clear cookies at any time through your browser settings:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-gray-700">
            <li><strong>Google Chrome:</strong> Settings &gt; Privacy and Security &gt; Cookies and other site data.</li>
            <li><strong>Mozilla Firefox:</strong> Options &gt; Privacy &amp; Security &gt; Cookies and Site Data.</li>
            <li><strong>Apple Safari:</strong> Preferences &gt; Privacy &gt; Manage Website Data.</li>
            <li><strong>Microsoft Edge:</strong> Settings &gt; Cookies and site permissions &gt; Manage and delete cookies.</li>
          </ul>
          <p className="text-xs text-gray-500">
            Please note that blocking essential storage may prevent you from placing orders or maintaining items in your shopping bag.
          </p>
        </section>

        {/* 5. Contact */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">
            5. Questions Regarding Cookies
          </h2>
          <p>
            For questions regarding our privacy practices or cookie management, please email our team at <a href="mailto:privacy@gorkhakart.com" className="text-sky-600 underline font-medium">privacy@gorkhakart.com</a> or write to:
          </p>
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-xs sm:text-sm space-y-0.5">
            <p><strong>Gorkhacart Nepal Private Limited</strong></p>
            <p>Putalisadak, Ward No. 28, Kathmandu, Nepal</p>
            <p>Phone: +977-1-4455667</p>
          </div>
        </section>
      </div>

      {/* Footer Navigation */}
      <div className="pt-6 border-t border-gray-200 flex flex-wrap gap-4 text-xs font-semibold text-gray-600">
        <Link href="/privacy" className="hover:text-sky-600">Privacy Policy</Link>
        <span>•</span>
        <Link href="/terms" className="hover:text-sky-600">Terms & Conditions</Link>
        <span>•</span>
        <Link href="/refunds" className="hover:text-sky-600">Return & Refund Policy</Link>
        <span>•</span>
        <Link href="/accessibility" className="hover:text-sky-600">Accessibility Statement</Link>
      </div>
    </div>
  );
}
