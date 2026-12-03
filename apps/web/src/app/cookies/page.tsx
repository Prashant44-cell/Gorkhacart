import React from "react";
import Link from "next/link";
import { Cookie, CheckCircle2, Shield, Settings, Sliders } from "lucide-react";

export const metadata = {
  title: "Cookies Policy | Gorkhacart Nepal",
  description: "Learn how Gorkhacart Nepal uses cookies and browser storage strictly to power your shopping experience without intrusive tracking.",
};

export default function CookiesPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl space-y-8 text-text-secondary">
      {/* Header */}
      <div className="border-b border-border-default pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-surface-warning-soft text-text-warning border border-border-default">
          <Cookie size={14} aria-hidden="true" /> Transparency
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          Cookies & Storage Policy
        </h1>
        <p className="text-sm text-text-muted">
          Last Updated: October 31, 2026 | Gorkhacart Nepal Pvt. Ltd.
        </p>
      </div>

      {/* Intro Box */}
      <div className="p-5 rounded-2xl bg-surface-warning-soft border border-border-default flex items-start gap-3">
        <Shield className="text-text-warning mt-0.5 shrink-0" size={20} aria-hidden="true" />
        <div className="text-xs sm:text-sm text-text-primary leading-relaxed">
          Gorkhacart believes in complete privacy. We use minimal browser storage strictly to make shopping work smoothly (such as remembering items in your cart, language preference, and login status). <strong>We do not use invasive third-party tracking or sell your browsing history to advertising networks.</strong>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-8 text-sm leading-relaxed divide-y divide-border-subtle">
        {/* 1. What are Cookies */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            1. What Are Cookies and Local Storage?
          </h2>
          <p>
            Cookies and browser local storage are small text files placed on your device (computer, smartphone, or tablet) when you visit a website. They allow the website to recognize your browser, maintain your active shopping cart between pages, and remember your display choices.
          </p>
        </section>

        {/* 2. Types of Cookies We Use */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            2. Categories of Storage We Use
          </h2>
          <div className="space-y-4">
            <div className="p-4 bg-surface-secondary rounded-xl border border-border-default space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary text-sm">Essential & Functional Storage</span>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-surface-success-soft text-text-success border border-border-default rounded-md">Always Active</span>
              </div>
              <p className="text-xs text-text-secondary">
                These are strictly necessary to provide you with basic shopping features. Without these, core functions like checkout, adding items to your cart, language toggle (Nepali/English), and logging into your account cannot function.
              </p>
              <div className="pt-2 text-xs text-text-muted font-mono space-y-0.5">
                <p>• <strong className="text-text-primary">cart-storage:</strong> Remembers products you have placed in your basket.</p>
                <p>• <strong className="text-text-primary">auth-session:</strong> Keeps you securely signed in to your account.</p>
                <p>• <strong className="text-text-primary">gorkhakart_lang:</strong> Remembers your language choice (Nepali or English).</p>
                <p>• <strong className="text-text-primary">gk_theme_preference:</strong> Remembers your theme selection (Light, Dark, or System).</p>
                <p>• <strong className="text-text-primary">gk_cookie_consent:</strong> Stores your cookie consent choice.</p>
              </div>
            </div>

            <div className="p-4 bg-surface-secondary rounded-xl border border-border-default space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary text-sm">Anonymous Analytics Storage</span>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-surface-info-soft text-text-info border border-border-default rounded-md">Consent Optional</span>
              </div>
              <p className="text-xs text-text-secondary">
                Collects aggregated, anonymous visit counts to help our technical team improve page load speeds and search reliability across Nepal. It does not profile your identity or follow you across other websites.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Third-Party Tracking Notice */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            3. No Invasive Third-Party Advertising
          </h2>
          <p>
            Unlike many commercial websites, Gorkhacart does <strong className="text-text-primary">NOT</strong> embed third-party advertising tracking networks (such as Meta Pixel or cross-site tracking pixels) that monitor your activity across the internet. Your shopping habits on Gorkhacart remain private to you.
          </p>
        </section>

        {/* 4. Managing and Clearing Cookies */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            4. How to Manage or Clear Cookies
          </h2>
          <p>
            You can control or clear cookies at any time through your browser settings:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-text-secondary">
            <li><strong className="text-text-primary">Google Chrome:</strong> Settings &gt; Privacy and Security &gt; Cookies and other site data.</li>
            <li><strong className="text-text-primary">Mozilla Firefox:</strong> Options &gt; Privacy &amp; Security &gt; Cookies and Site Data.</li>
            <li><strong className="text-text-primary">Apple Safari:</strong> Preferences &gt; Privacy &gt; Manage Website Data.</li>
            <li><strong className="text-text-primary">Microsoft Edge:</strong> Settings &gt; Cookies and site permissions &gt; Manage and delete cookies.</li>
          </ul>
          <p className="text-xs text-text-muted">
            Please note that blocking essential storage may prevent you from placing orders or maintaining items in your shopping bag.
          </p>
        </section>

        {/* 5. Contact */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            5. Questions Regarding Cookies
          </h2>
          <p>
            For questions regarding our privacy practices or cookie management, please email our team at <a href="mailto:privacy@gorkhakart.com" className="text-text-info underline font-medium">privacy@gorkhakart.com</a> or write to:
          </p>
          <div className="p-4 bg-surface-secondary rounded-xl border border-border-default text-xs sm:text-sm text-text-primary space-y-0.5">
            <p><strong>Gorkhacart Nepal Private Limited</strong></p>
            <p>Putalisadak, Ward No. 28, Kathmandu, Nepal</p>
            <p>Phone: +977-1-4455667</p>
          </div>
        </section>
      </div>

      {/* Footer Navigation */}
      <div className="pt-6 border-t border-border-default flex flex-wrap gap-4 text-xs font-semibold text-text-secondary">
        <Link href="/privacy" className="hover:text-text-info">Privacy Policy</Link>
        <span>•</span>
        <Link href="/terms" className="hover:text-text-info">Terms & Conditions</Link>
        <span>•</span>
        <Link href="/refunds" className="hover:text-text-info">Return & Refund Policy</Link>
        <span>•</span>
        <Link href="/accessibility" className="hover:text-text-info">Accessibility Statement</Link>
      </div>
    </div>
  );
}
