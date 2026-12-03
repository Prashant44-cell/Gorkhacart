"use client";

import { useState } from "react";
import Link from "next/link";
import {
  HelpCircle,
  Search,
  ChevronDown,
  Truck,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  PhoneCall,
  Mail,
  MessageSquare,
  Package,
  ArrowRight,
  MapPin,
  CheckCircle2,
  ShoppingBag
} from "lucide-react";

const FAQS = [
  {
    q: "How do I place an order on Gorkhacart?",
    a: "Browsing and purchasing is easy: Search for your desired product or browse by category. Click 'Add to Cart' or 'Buy Now'. In your cart, review quantities, enter your Nepal delivery address, choose your payment method (Cash on Delivery, eSewa, or Khalti), and click 'Confirm Order'."
  },
  {
    q: "What payment methods are supported in Nepal?",
    a: "We support Cash on Delivery (COD) across all 77 districts of Nepal, eSewa Digital Wallet, Khalti Wallet, Fonepay QR, and Visa / Mastercard debit and credit cards."
  },
  {
    q: "How long does delivery take inside and outside Kathmandu Valley?",
    a: "Inside Kathmandu Valley (Kathmandu, Lalitpur, Bhaktapur), orders are delivered within 24 to 48 hours. For destinations outside the valley (Pokhara, Biratnagar, Chitwan, Butwal, and provincial hubs), delivery takes between 3 to 5 business days."
  },
  {
    q: "What is Gorkhacart's 7-Day Return and Refund policy?",
    a: "If an item is defective, damaged, or not as described, you can initiate a return within 7 calendar days of delivery through your Gorkhacart account or by contacting support. We will arrange a free courier pickup and issue a full refund to your wallet or bank account."
  },
  {
    q: "What does the 'Made in Nepal 🇳🇵' badge mean?",
    a: "The 'Made in Nepal' badge is awarded only to verified domestic goods, handloom textiles (such as Palpali Dhaka), locally formulated organics, and Nepali tech innovations that have undergone origin certification."
  },
  {
    q: "How do I become a verified seller on Gorkhacart?",
    a: "Seller registration is currently unavailable. Products are managed by Gorkhacart administrators."
  }
];

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const filteredFaqs = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl space-y-12">
      {/* Help Hero */}
      <div className="rounded-3xl bg-gradient-to-r from-surface-info-soft via-surface-primary to-surface-accent-soft text-text-primary border border-border-default p-8 md:p-12 text-center space-y-4 shadow-2xs">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-surface-primary text-text-info border border-border-default">
          <HelpCircle size={14} /> Gorkhacart Customer Support
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-primary">
          How can we help you today?
        </h1>
        <p className="text-xs sm:text-sm text-text-secondary max-w-lg mx-auto">
          Search frequently asked questions, learn how to buy, track your parcel, or get in touch with our Kathmandu team.
        </p>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto pt-2">
          <div className="relative flex items-center bg-input-background rounded-xl overflow-hidden shadow-2xs border border-input-border">
            <Search className="absolute left-4 text-text-muted" size={18} aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search help topics (e.g. returns, payment, delivery in Pokhara)..."
              className="no-floating-input w-full py-3 pl-12 pr-4 text-xs sm:text-sm bg-transparent text-text-primary placeholder:text-placeholder-text focus:outline-none border-none"
            />
          </div>
        </div>
      </div>

      {/* Quick Action Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          href="/track-order"
          className="p-5 bg-surface-primary rounded-2xl border border-border-default hover:border-accent-info shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-surface-info-soft group-hover:bg-accent-info text-text-info group-hover:text-text-inverse flex items-center justify-center transition-colors mb-2">
            <Package size={22} aria-hidden="true" />
          </div>
          <p className="font-bold text-xs sm:text-sm text-text-primary">Track Order</p>
          <p className="text-[11px] text-text-secondary mt-0.5">Check courier status</p>
        </Link>

        <Link
          href="/refunds"
          className="p-5 bg-surface-primary rounded-2xl border border-border-default hover:border-accent-info shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-surface-warning-soft group-hover:bg-accent-primary text-text-warning group-hover:text-white flex items-center justify-center transition-colors mb-2">
            <RotateCcw size={22} aria-hidden="true" />
          </div>
          <p className="font-bold text-xs sm:text-sm text-text-primary">Returns & Refunds</p>
          <p className="text-[11px] text-text-secondary mt-0.5">7-day return policy</p>
        </Link>

        <a
          href="#payment"
          className="p-5 bg-surface-primary rounded-2xl border border-border-default hover:border-accent-info shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-surface-success-soft group-hover:bg-accent-success-solid text-text-success group-hover:text-white flex items-center justify-center transition-colors mb-2">
            <CreditCard size={22} aria-hidden="true" />
          </div>
          <p className="font-bold text-xs sm:text-sm text-text-primary">Payment Help</p>
          <p className="text-[11px] text-text-secondary mt-0.5">eSewa, Khalti, COD</p>
        </a>

        <a
          href="#contact"
          className="p-5 bg-surface-primary rounded-2xl border border-border-default hover:border-accent-info shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-surface-info-soft group-hover:bg-accent-info text-text-info group-hover:text-text-inverse flex items-center justify-center transition-colors mb-2">
            <PhoneCall size={22} aria-hidden="true" />
          </div>
          <p className="font-bold text-xs sm:text-sm text-text-primary">Contact Support</p>
          <p className="text-[11px] text-text-secondary mt-0.5">Call or email us</p>
        </a>
      </div>

      {/* How to Buy Guide Section */}
      <section id="how-to-buy" className="bg-surface-primary rounded-3xl p-6 sm:p-10 border border-border-default shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-text-info font-bold text-xs uppercase tracking-wider">
          <ShoppingBag size={18} aria-hidden="true" />
          <span>Shopping Guide</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-text-primary tracking-tight">
            How to Buy on Gorkhacart
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Follow 4 simple steps to shop authentic products with doorstep delivery anywhere in Nepal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-2">
            <div className="w-8 h-8 rounded-full bg-accent-info text-text-inverse font-bold flex items-center justify-center text-xs shadow-sm">
              1
            </div>
            <h3 className="font-bold text-sm text-text-primary">Search &amp; Discover</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Explore curated categories, search authentic Nepali crafts, electronics, or discover flash deals.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-2">
            <div className="w-8 h-8 rounded-full bg-accent-info text-text-inverse font-bold flex items-center justify-center text-xs shadow-sm">
              2
            </div>
            <h3 className="font-bold text-sm text-text-primary">Add to Cart</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Select items, choose quantities, and review order totals before proceeding to checkout.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-2">
            <div className="w-8 h-8 rounded-full bg-accent-info text-text-inverse font-bold flex items-center justify-center text-xs shadow-sm">
              3
            </div>
            <h3 className="font-bold text-sm text-text-primary">Enter Nepal Address</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Specify your delivery district across all 77 districts, municipal ward, and local landmark.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface-secondary border border-border-default space-y-2">
            <div className="w-8 h-8 rounded-full bg-accent-info text-text-inverse font-bold flex items-center justify-center text-xs shadow-sm">
              4
            </div>
            <h3 className="font-bold text-sm text-text-primary">COD or Digital Pay</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Pay upon doorstep delivery via Cash on Delivery, or instantly with eSewa, Khalti, or Fonepay QR.
            </p>
          </div>
        </div>
      </section>

      {/* Shipping & Delivery Section */}
      <section id="shipping" className="bg-surface-primary rounded-3xl p-6 sm:p-10 border border-border-default shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-text-info font-bold text-xs uppercase tracking-wider">
          <Truck size={18} aria-hidden="true" />
          <span>Logistics &amp; Delivery</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-text-primary tracking-tight">
            Shipping &amp; Delivery Across Nepal
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Fast, secure parcel dispatch reaching every corner of Nepal from Mechi to Mahakali.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-surface-info-soft border border-border-default space-y-2">
            <span className="text-xs font-bold text-text-info uppercase tracking-wide block">Kathmandu Valley</span>
            <h3 className="font-bold text-base text-text-primary">24 – 48 Hours Delivery</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Express motorbike &amp; van delivery across Kathmandu, Lalitpur, and Bhaktapur with rates calculated based on your delivery address.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-surface-info-soft border border-border-default space-y-2">
            <span className="text-xs font-bold text-text-info uppercase tracking-wide block">Major Regional Hubs</span>
            <h3 className="font-bold text-base text-text-primary">2 – 3 Business Days</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Direct dispatch to Pokhara, Chitwan, Biratnagar, Butwal, Birgunj, Dharan, and Nepalgunj via verified courier partners.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-surface-info-soft border border-border-default space-y-2">
            <span className="text-xs font-bold text-text-info uppercase tracking-wide block">77 Districts Coverage</span>
            <h3 className="font-bold text-base text-text-primary">3 – 5 Business Days</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Nationwide reach through provincial logistics centers. Full live tracking available via your order reference number.
            </p>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between flex-wrap gap-3 p-4 bg-surface-secondary rounded-2xl border border-border-default">
          <div className="flex items-center gap-2 text-xs text-text-primary">
            <CheckCircle2 size={16} className="text-text-success shrink-0" aria-hidden="true" />
            <span>Have an existing tracking ID? Check live courier movements in real time.</span>
          </div>
          <Link
            href="/track-order"
            className="text-xs font-bold text-text-info hover:underline flex items-center gap-1"
          >
            Go to Track Order <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Payment Options Section */}
      <section id="payment" className="bg-surface-primary rounded-3xl p-6 sm:p-10 border border-border-default shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-text-success font-bold text-xs uppercase tracking-wider">
          <CreditCard size={18} aria-hidden="true" />
          <span>Payment Gateways</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-text-primary tracking-tight">
            Nepal Payment Methods &amp; Security
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Safe, verified, multi-channel payment solutions for shoppers nationwide.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl border border-border-default bg-surface-secondary space-y-2 shadow-2xs">
            <div className="text-base font-bold text-text-primary flex items-center gap-1.5">
              <span aria-hidden="true">💵</span> Cash on Delivery (COD)
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Pay cash at your doorstep once you receive and inspect your parcel. Available across all 77 districts.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-border-default bg-surface-secondary space-y-2 shadow-2xs">
            <div className="text-base font-bold text-text-success flex items-center gap-1.5">
              <span aria-hidden="true">🟢</span> eSewa Digital Wallet
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Instant biometric or PIN authorization via Nepal&apos;s leading digital wallet with zero transaction surcharges.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-border-default bg-surface-secondary space-y-2 shadow-2xs">
            <div className="text-base font-bold text-text-accent flex items-center gap-1.5">
              <span aria-hidden="true">🟣</span> Khalti Digital Wallet
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Fast mobile wallet checkout with exclusive cashback and rewards on eligible promotional purchases.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-border-default bg-surface-secondary space-y-2 shadow-2xs">
            <div className="text-base font-bold text-text-info flex items-center gap-1.5">
              <span aria-hidden="true">💳</span> Cards &amp; Fonepay QR
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Scan &amp; pay via any Nepali mobile banking app using Fonepay QR, or pay with Visa &amp; Mastercard debit/credit cards.
            </p>
          </div>
        </div>
      </section>

      {/* Returns & Refunds Section */}
      <section id="returns" className="bg-surface-primary rounded-3xl p-6 sm:p-10 border border-border-default shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-text-warning font-bold text-xs uppercase tracking-wider">
          <RotateCcw size={18} aria-hidden="true" />
          <span>Consumer Protection</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text-primary tracking-tight">
              7-Day Return &amp; Refund Guarantee
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              Shop with confidence under the Nepal Consumer Protection Act 2075.
            </p>
          </div>
          <Link
            href="/refunds"
            className="inline-flex items-center gap-2 px-5 py-2.5 btn-primary-orange rounded-xl text-xs font-bold shadow-sm shrink-0 self-start md:self-auto"
          >
            <span>Read Complete Policy</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-surface-warning-soft border border-border-default space-y-1.5">
            <span className="font-bold text-text-warning block text-sm">7-Day Free Pickup</span>
            <p className="text-text-secondary leading-relaxed">
              Request a return within 7 calendar days of delivery for damaged, defective, or mismatched items. Free courier pickup arranged.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface-warning-soft border border-border-default space-y-1.5">
            <span className="font-bold text-text-warning block text-sm">Original Condition</span>
            <p className="text-text-secondary leading-relaxed">
              Items must have original tags, security seals, and accessories intact. Unused products are inspected upon return arrival.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface-warning-soft border border-border-default space-y-1.5">
            <span className="font-bold text-text-warning block text-sm">Fast 3-Day Reimbursement</span>
            <p className="text-text-secondary leading-relaxed">
              Refunds are credited directly to your original payment method (eSewa, Khalti, or bank account) within 3 working days of verification.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <div className="bg-surface-primary rounded-3xl p-6 sm:p-10 border border-border-default shadow-sm space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-text-primary tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Common questions regarding ordering, deliveries, returns, and payments in Nepal.
          </p>
        </div>

        <div className="divide-y divide-border-subtle">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;

            return (
              <div key={idx} className="py-4">
                <button
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between text-left text-sm font-bold text-text-primary hover:text-text-info transition-colors gap-4"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className={`text-text-muted shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180 text-text-info" : ""
                      }`}
                  />
                </button>
                {isOpen && (
                  <p className="text-xs sm:text-sm text-text-secondary leading-relaxed mt-2.5 animate-in fade-in duration-150">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Contact Section */}
      <div id="contact" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 sm:p-8 bg-surface-primary rounded-3xl border border-border-default shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center">
            <PhoneCall size={24} aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-text-primary">Phone Support</h3>
            <p className="text-xs text-text-secondary mt-1">
              Speak directly with our customer care representatives in Kathmandu.
            </p>
          </div>
          <div className="pt-2">
            <a
              href="tel:01-4455667"
              className="text-lg font-bold text-text-info hover:underline"
            >
              +977-1-4455667 / 4455668
            </a>
            <p className="text-[11px] text-text-muted mt-1">Available 9:00 AM – 8:00 PM (Sunday to Friday)</p>
          </div>
        </div>

        <div className="p-6 sm:p-8 bg-surface-primary rounded-3xl border border-border-default shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center">
            <Mail size={24} aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-text-primary">Email Customer Service</h3>
            <p className="text-xs text-text-secondary mt-1">
              Send us your query or screenshot of order issues for fast resolution.
            </p>
          </div>
          <div className="pt-2">
            <a
              href="mailto:support@gorkhakart.com"
              className="text-lg font-bold text-text-info hover:underline"
            >
              support@gorkhakart.com
            </a>
            <p className="text-[11px] text-text-muted mt-1">Average response time: within 2 business hours</p>
          </div>
        </div>
      </div>
    </div>
  );
}
