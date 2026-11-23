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
      <div className="rounded-3xl bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#075985] text-white p-8 md:p-12 text-center space-y-4 shadow-md">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md">
          <HelpCircle size={14} /> Gorkhacart Customer Support
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          How can we help you today?
        </h1>
        <p className="text-xs sm:text-sm text-white/90 max-w-lg mx-auto">
          Search frequently asked questions, learn how to buy, track your parcel, or get in touch with our Kathmandu team.
        </p>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto pt-2">
          <div className="relative flex items-center bg-white rounded-xl overflow-hidden shadow-lg border border-gray-100">
            <Search className="absolute left-4 text-gray-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search help topics (e.g. returns, payment, delivery in Pokhara)..."
              className="w-full py-3 pl-12 pr-4 text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Quick Action Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          href="/track-order"
          className="p-5 bg-white rounded-2xl border border-gray-200 hover:border-sky-300 shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-sky-50 group-hover:bg-sky-500 text-sky-600 group-hover:text-white flex items-center justify-center transition-colors mb-2">
            <Package size={22} />
          </div>
          <p className="font-bold text-xs sm:text-sm text-gray-900">Track Order</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Check courier status</p>
        </Link>

        <Link
          href="/refunds"
          className="p-5 bg-white rounded-2xl border border-gray-200 hover:border-sky-300 shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-50 group-hover:bg-amber-600 text-amber-600 group-hover:text-white flex items-center justify-center transition-colors mb-2">
            <RotateCcw size={22} />
          </div>
          <p className="font-bold text-xs sm:text-sm text-gray-900">Returns & Refunds</p>
          <p className="text-[11px] text-gray-500 mt-0.5">7-day return policy</p>
        </Link>

        <a
          href="#payment"
          className="p-5 bg-white rounded-2xl border border-gray-200 hover:border-sky-300 shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 group-hover:bg-emerald-600 text-emerald-600 group-hover:text-white flex items-center justify-center transition-colors mb-2">
            <CreditCard size={22} />
          </div>
          <p className="font-bold text-xs sm:text-sm text-gray-900">Payment Help</p>
          <p className="text-[11px] text-gray-500 mt-0.5">eSewa, Khalti, COD</p>
        </a>

        <a
          href="#contact"
          className="p-5 bg-white rounded-2xl border border-gray-200 hover:border-sky-300 shadow-2xs hover:shadow-md transition-all flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 group-hover:bg-[#0f136d] text-[#0f136d] group-hover:text-white flex items-center justify-center transition-colors mb-2">
            <PhoneCall size={22} />
          </div>
          <p className="font-bold text-xs sm:text-sm text-gray-900">Contact Support</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Call or email us</p>
        </a>
      </div>

      {/* How to Buy Guide Section */}
      <section id="how-to-buy" className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-sky-700 font-bold text-xs uppercase tracking-wider">
          <ShoppingBag size={18} />
          <span>Shopping Guide</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            How to Buy on Gorkhacart
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Follow 4 simple steps to shop authentic products with doorstep delivery anywhere in Nepal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-2">
            <div className="w-8 h-8 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center text-xs shadow-sm">
              1
            </div>
            <h3 className="font-bold text-sm text-gray-900">Search &amp; Discover</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Explore curated categories, search authentic Nepali crafts, electronics, or discover flash deals.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-2">
            <div className="w-8 h-8 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center text-xs shadow-sm">
              2
            </div>
            <h3 className="font-bold text-sm text-gray-900">Add to Cart</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Select items, choose quantities, and review order totals before proceeding to checkout.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-2">
            <div className="w-8 h-8 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center text-xs shadow-sm">
              3
            </div>
            <h3 className="font-bold text-sm text-gray-900">Enter Nepal Address</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Specify your delivery district across all 77 districts, municipal ward, and local landmark.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-2">
            <div className="w-8 h-8 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center text-xs shadow-sm">
              4
            </div>
            <h3 className="font-bold text-sm text-gray-900">COD or Digital Pay</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Pay upon doorstep delivery via Cash on Delivery, or instantly with eSewa, Khalti, or Fonepay QR.
            </p>
          </div>
        </div>
      </section>

      {/* Shipping & Delivery Section */}
      <section id="shipping" className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-sky-700 font-bold text-xs uppercase tracking-wider">
          <Truck size={18} />
          <span>Logistics &amp; Delivery</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            Shipping &amp; Delivery Across Nepal
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Fast, secure parcel dispatch reaching every corner of Nepal from Mechi to Mahakali.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-sky-50/60 border border-sky-200/70 space-y-2">
            <span className="text-xs font-bold text-sky-800 uppercase tracking-wide block">Kathmandu Valley</span>
            <h3 className="font-bold text-base text-gray-900">24 – 48 Hours Delivery</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Express motorbike &amp; van delivery across Kathmandu, Lalitpur, and Bhaktapur with rates calculated based on your delivery address.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-sky-50/60 border border-sky-200/70 space-y-2">
            <span className="text-xs font-bold text-sky-800 uppercase tracking-wide block">Major Regional Hubs</span>
            <h3 className="font-bold text-base text-gray-900">2 – 3 Business Days</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Direct dispatch to Pokhara, Chitwan, Biratnagar, Butwal, Birgunj, Dharan, and Nepalgunj via verified courier partners.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-sky-50/60 border border-sky-200/70 space-y-2">
            <span className="text-xs font-bold text-sky-800 uppercase tracking-wide block">77 Districts Coverage</span>
            <h3 className="font-bold text-base text-gray-900">3 – 5 Business Days</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Nationwide reach through provincial logistics centers. Full live tracking available via your order reference number.
            </p>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between flex-wrap gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200">
          <div className="flex items-center gap-2 text-xs text-gray-700">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>Have an existing tracking ID? Check live courier movements in real time.</span>
          </div>
          <Link
            href="/track-order"
            className="text-xs font-bold text-sky-700 hover:underline flex items-center gap-1"
          >
            Go to Track Order <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* Payment Options Section */}
      <section id="payment" className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase tracking-wider">
          <CreditCard size={18} />
          <span>Payment Gateways</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            Nepal Payment Methods &amp; Security
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Safe, verified, multi-channel payment solutions for shoppers nationwide.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl border border-gray-200 bg-white space-y-2 shadow-2xs">
            <div className="text-base font-bold text-gray-900 flex items-center gap-1.5">
              <span>💵</span> Cash on Delivery (COD)
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Pay cash at your doorstep once you receive and inspect your parcel. Available across all 77 districts.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-gray-200 bg-white space-y-2 shadow-2xs">
            <div className="text-base font-bold text-emerald-700 flex items-center gap-1.5">
              <span>🟢</span> eSewa Digital Wallet
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Instant biometric or PIN authorization via Nepal&apos;s leading digital wallet with zero transaction surcharges.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-gray-200 bg-white space-y-2 shadow-2xs">
            <div className="text-base font-bold text-purple-700 flex items-center gap-1.5">
              <span>🟣</span> Khalti Digital Wallet
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Fast mobile wallet checkout with exclusive cashback and rewards on eligible promotional purchases.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-gray-200 bg-white space-y-2 shadow-2xs">
            <div className="text-base font-bold text-blue-700 flex items-center gap-1.5">
              <span>💳</span> Cards &amp; Fonepay QR
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Scan &amp; pay via any Nepali mobile banking app using Fonepay QR, or pay with Visa &amp; Mastercard debit/credit cards.
            </p>
          </div>
        </div>
      </section>

      {/* Returns & Refunds Section */}
      <section id="returns" className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-2 text-amber-700 font-bold text-xs uppercase tracking-wider">
          <RotateCcw size={18} />
          <span>Consumer Protection</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
              7-Day Return &amp; Refund Guarantee
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Shop with confidence under the Nepal Consumer Protection Act 2075.
            </p>
          </div>
          <Link
            href="/refunds"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm shrink-0 self-start md:self-auto"
          >
            <span>Read Complete Policy</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/70 space-y-1.5">
            <span className="font-bold text-amber-900 block text-sm">7-Day Free Pickup</span>
            <p className="text-gray-700 leading-relaxed">
              Request a return within 7 calendar days of delivery for damaged, defective, or mismatched items. Free courier pickup arranged.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/70 space-y-1.5">
            <span className="font-bold text-amber-900 block text-sm">Original Condition</span>
            <p className="text-gray-700 leading-relaxed">
              Items must have original tags, security seals, and accessories intact. Unused products are inspected upon return arrival.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/70 space-y-1.5">
            <span className="font-bold text-amber-900 block text-sm">Fast 3-Day Reimbursement</span>
            <p className="text-gray-700 leading-relaxed">
              Refunds are credited directly to your original payment method (eSewa, Khalti, or bank account) within 3 working days of verification.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Common questions regarding ordering, deliveries, returns, and payments in Nepal.
          </p>
        </div>

        <div className="divide-y divide-gray-100">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;

            return (
              <div key={idx} className="py-4">
                <button
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between text-left text-sm font-bold text-gray-800 hover:text-sky-600 transition-colors gap-4"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    className={`text-gray-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-sky-600" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mt-2.5 animate-in fade-in duration-150">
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
        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-gray-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
            <PhoneCall size={24} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-gray-900">Phone Support</h3>
            <p className="text-xs text-gray-500 mt-1">
              Speak directly with our customer care representatives in Kathmandu.
            </p>
          </div>
          <div className="pt-2">
            <a
              href="tel:01-4455667"
              className="text-lg font-bold text-sky-700 hover:underline"
            >
              +977-1-4455667 / 4455668
            </a>
            <p className="text-[11px] text-gray-400 mt-1">Available 9:00 AM – 8:00 PM (Sunday to Friday)</p>
          </div>
        </div>

        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-gray-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-[#0f136d] flex items-center justify-center">
            <Mail size={24} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-gray-900">Email Customer Service</h3>
            <p className="text-xs text-gray-500 mt-1">
              Send us your query or screenshot of order issues for fast resolution.
            </p>
          </div>
          <div className="pt-2">
            <a
              href="mailto:support@gorkhakart.com"
              className="text-lg font-bold text-[#0f136d] hover:underline"
            >
              support@gorkhakart.com
            </a>
            <p className="text-[11px] text-gray-400 mt-1">Average response time: within 2 business hours</p>
          </div>
        </div>
      </div>
    </div>
  );
}
