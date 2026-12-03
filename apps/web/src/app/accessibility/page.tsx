import React from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Keyboard, HelpCircle, Mail, PhoneCall } from "lucide-react";

export const metadata = {
  title: "Accessibility Statement | Gorkhacart Nepal",
  description: "Accessibility statement and commitment of Gorkhacart Nepal to WCAG 2.1 AA digital accessibility standards for all Nepali citizens.",
};

export default function AccessibilityPage() {
  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl space-y-8 text-text-secondary">
      {/* Header */}
      <div className="border-b border-border-default pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-surface-info-soft text-text-info border border-border-default">
          <Eye size={14} aria-hidden="true" /> Inclusion & Usability
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          Accessibility Statement
        </h1>
        <p className="text-sm text-text-muted">
          Commitment to Universal Access | Last Updated: October 31, 2026
        </p>
      </div>

      {/* Intro Box */}
      <div className="p-5 rounded-2xl bg-surface-info-soft border border-border-default flex items-start gap-3">
        <CheckCircle2 className="text-text-info mt-0.5 shrink-0" size={20} aria-hidden="true" />
        <div className="text-xs sm:text-sm text-text-primary leading-relaxed">
          <strong>Gorkhacart Nepal</strong> is committed to ensuring that our digital shopping platform is accessible to all individuals, including people with disabilities and users who rely on assistive technologies such as screen readers and keyboard navigation. We strive to adhere to the <strong>Web Content Accessibility Guidelines (WCAG) 2.2 Level AA</strong> standards.
        </div>
      </div>

      {/* Standards Implemented */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-text-primary">Key Accessibility Standards We Implement</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-surface-primary rounded-2xl border border-border-default shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 text-text-info font-bold text-sm">
              <Keyboard size={16} aria-hidden="true" /> Keyboard Navigation
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              All major interactive elements—including search bars, navigation links, filters, form fields, and checkout buttons—can be operated using only a keyboard (Tab, Shift+Tab, Enter, Space, and Escape).
            </p>
          </div>

          <div className="p-4 bg-surface-primary rounded-2xl border border-border-default shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 text-text-info font-bold text-sm">
              <Eye size={16} aria-hidden="true" /> High Colour Contrast
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              We design with minimum contrast ratios of 4.5:1 for regular text and 3:1 for large text against background colors across Light and Dark modes, ensuring optimal legibility for users with low vision or color sensitivity.
            </p>
          </div>

          <div className="p-4 bg-surface-primary rounded-2xl border border-border-default shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 text-text-info font-bold text-sm">
              <CheckCircle2 size={16} aria-hidden="true" /> Alternative Text for Images
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Product photos, badges, and brand icons feature descriptive text alternatives (alt tags) to ensure screen-reader users understand product details and context.
            </p>
          </div>

          <div className="p-4 bg-surface-primary rounded-2xl border border-border-default shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 text-text-info font-bold text-sm">
              <HelpCircle size={16} aria-hidden="true" /> Descriptive Form Labels & Errors
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              All input fields feature clear, explicit labels and instructions. In case of validation issues, helpful plain-language feedback indicates the exact field requiring attention.
            </p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-8 text-sm leading-relaxed divide-y divide-border-subtle">
        {/* 1. Assistive Technologies Supported */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            1. Assistive Technologies & Browsers Supported
          </h2>
          <p>
            Gorkhacart is engineered to work reliably with modern web browsers and assistive technology environments:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-text-secondary">
            <li>Screen readers including NVDA, JAWS, VoiceOver on iOS/macOS, and TalkBack on Android devices.</li>
            <li>Operating system high-contrast display modes, dark mode preferences, and custom text zoom up to 200% without layout disruption.</li>
            <li>Popular browsers including Google Chrome, Mozilla Firefox, Apple Safari, and Microsoft Edge.</li>
          </ul>
        </section>

        {/* 2. Ongoing Improvements */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            2. Continuous Improvement & Audit Routine
          </h2>
          <p>
            Digital accessibility is an ongoing effort. Our design and engineering teams regularly conduct audits, verify keyboard focus indicators, and review user feedback to eliminate barriers and improve the shopping experience for every citizen in Nepal.
          </p>
        </section>

        {/* 3. Feedback and Contact */}
        <section className="pt-6 space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            3. Accessibility Feedback & Assistance
          </h2>
          <p>
            If you encounter any difficulty accessing content, navigating our web application, or placing an order using assistive tools, please reach out to our dedicated accessibility coordinator:
          </p>
          <div className="p-4 bg-surface-secondary rounded-xl border border-border-default text-xs sm:text-sm text-text-primary space-y-1">
            <p><strong>Accessibility Coordinator:</strong> Digital Inclusion Desk</p>
            <p><strong>Email:</strong> accessibility@gorkhakart.com</p>
            <p><strong>Hotline:</strong> +977-1-4455667 (9:00 AM – 7:00 PM Sunday to Friday)</p>
            <p><strong>Physical Address:</strong> Gorkhacart Nepal Pvt. Ltd., Putalisadak, Ward No. 28, Kathmandu, Nepal</p>
          </div>
          <p className="text-xs text-text-muted">
            When reporting an issue, please describe the specific page URL, the assistive technology you were using, and the barrier you encountered so we can resolve it promptly.
          </p>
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
        <Link href="/cookies" className="hover:text-text-info">Cookies Policy</Link>
      </div>
    </div>
  );
}
