import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, Truck, Heart, Award, ArrowLeft, Users, CheckCircle2, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "About Gorkhacart Nepal | Heritage & Leadership 🇳🇵",
  description: "Learn about Gorkhacart's mission, leadership team, and artisan partners empowering digital commerce and local trade across 77 districts of Nepal.",
  alternates: {
    canonical: "/about",
  },
};

const TEAM_MEMBERS = [
  {
    name: "Prashant Vyahut",
    role: "Founder & Lead Architect",
    bio: "Full-stack distributed systems engineer with deep expertise in high-concurrency e-commerce architectures, security hardening, and digital commerce inclusion across South Asia.",
    initials: "PV",
    badge: "Engineering & Architecture",
  },
  {
    name: "Sushma Shrestha",
    role: "Head of Artisan Partnerships",
    bio: "Advocate for traditional Nepali craftsmanship with over 8 years curating authentic Palpali Dhaka weavers, brass artisans from Patan, and organic agricultural cooperatives from Nuwakot and Jumla.",
    initials: "SS",
    badge: "Artisan Ecosystem",
  },
  {
    name: "Bikash Thapa",
    role: "Director of National Logistics",
    bio: "Supply chain veteran who scaled multi-modal courier logistics reaching mountainous districts across Mechi to Mahakali with dependable Cash on Delivery and parcel tracking.",
    initials: "BT",
    badge: "Fulfillment & COD",
  },
  {
    name: "Anjali Gurung",
    role: "Customer Trust & Safety Lead",
    bio: "Dedicated to consumer protection and merchant verification under Nepal Consumer Protection Act 2075, overseeing genuine product vetting and our 7-day hassle-free return guarantee.",
    initials: "AG",
    badge: "Consumer Protection",
  },
];

export default function AboutPage() {
  const authorSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About Gorkhacart Nepal",
    description: "Company history, leadership team, and artisan empowerment mission of Gorkhacart.",
    mainEntity: {
      "@type": "Organization",
      name: "Gorkhacart Nepal Pvt. Ltd.",
      founder: {
        "@type": "Person",
        name: "Prashant Vyahut",
        jobTitle: "Founder & Lead Architect",
      },
      employee: TEAM_MEMBERS.map((m) => ({
        "@type": "Person",
        name: m.name,
        jobTitle: m.role,
        description: m.bio,
      })),
    },
  };

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(authorSchema) }}
      />

      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-sky-600 flex items-center gap-1">
          <ArrowLeft size={14} /> Back to Home
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-semibold">About Gorkhacart</span>
      </div>

      {/* Hero Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
          <span>🇳🇵</span> Proudly Made in Nepal
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
          Building Nepal's Most Trusted Digital Commerce Platform
        </h1>
        <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
          Gorkhacart was born with a single mission: to empower Nepali consumers and local entrepreneurs with a world-class, reliable, and convenient online shopping experience across all 77 districts of Nepal.
        </p>
      </div>

      {/* Story & Vision */}
      <div id="story" className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900">Our Story & Heritage</h2>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            Inspired by the resilience and integrity embodied by the Gorkha spirit, Gorkhacart combines state-of-the-art e-commerce engineering with deep local understanding of the Nepali marketplace.
          </p>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            From handcrafted Palpali Dhaka textiles and organic Nuwakot cow ghee to the latest smartphones and home appliances, we connect verified merchants directly with shoppers with zero friction.
          </p>
        </div>
        <div className="p-6 rounded-xl bg-sky-50/70 border border-sky-200/60 space-y-3">
          <h3 className="font-bold text-sm text-sky-800 uppercase tracking-wider">
            Our Commitments to You
          </h3>
          <ul className="space-y-2.5 text-xs text-gray-700">
            <li className="flex items-start gap-2">
              <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>100% Genuine Products:</strong> Zero counterfeit tolerance with verified merchant vetting.</span>
            </li>
            <li className="flex items-start gap-2">
              <Truck size={16} className="text-sky-600 shrink-0 mt-0.5" />
              <span><strong>Nationwide Delivery:</strong> Efficient courier partnerships reaching Mechi to Mahakali.</span>
            </li>
            <li className="flex items-start gap-2">
              <Heart size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <span><strong>Nepali Artisan Uplift:</strong> Dedicated platform visibility for genuine Made in Nepal innovations.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Leadership & Editorial Team (E-E-A-T Author Bios) */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">
            <Users size={14} className="text-sky-600" />
            <span>Leadership & Editorial Team</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">The People Behind Gorkhacart</h2>
          <p className="text-xs sm:text-sm text-gray-500">
            Meet the engineers, supply-chain leaders, and artisan curators committed to building a transparent digital economy for Nepal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="bg-white p-6 rounded-2xl border border-gray-200 shadow-2xs space-y-3 hover:border-sky-300 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-sky-600 to-sky-400 text-white font-extrabold flex items-center justify-center text-sm shadow-sm">
                  {member.initials}
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{member.name}</h3>
                  <p className="text-xs text-sky-700 font-semibold">{member.role}</p>
                </div>
                <span className="ml-auto text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-0.5 rounded-full">
                  {member.badge}
                </span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                {member.bio}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Made in Nepal Heritage Focus */}
      <section className="bg-gradient-to-br from-amber-50 to-orange-50/50 p-6 sm:p-8 rounded-3xl border border-amber-200/80 space-y-4">
        <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
          <Award size={18} className="text-amber-700" />
          <span>Made in Nepal Quality Charter</span>
        </div>
        <h2 className="text-xl font-bold text-gray-900">
          Empowering Local Producers from Himalayan Valleys to the Terai
        </h2>
        <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
          Gorkhacart provides dedicated shelf-space and zero commission surcharges for indigenous agricultural, herbal, and handcraft goods:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-white/80 p-3.5 rounded-xl border border-amber-200/60 space-y-1">
            <span className="font-bold text-gray-900 block">🌿 Organic Agriculture</span>
            <span className="text-gray-600">Jumla walnuts, Ilam orthodox black tea, Mustang apples, and pure Nuwakot cow ghee.</span>
          </div>
          <div className="bg-white/80 p-3.5 rounded-xl border border-amber-200/60 space-y-1">
            <span className="font-bold text-gray-900 block">🧵 Heritage Textiles</span>
            <span className="text-gray-600">Palpali Dhaka topis, handloom shawls, Bhaktapur clay handicrafts, and hemp bags.</span>
          </div>
          <div className="bg-white/80 p-3.5 rounded-xl border border-amber-200/60 space-y-1">
            <span className="font-bold text-gray-900 block">⚡ Tech & Gadget Hub</span>
            <span className="text-gray-600">Authorized Nepali electronics distributors with genuine manufacturer warranty and VAT bills.</span>
          </div>
        </div>
      </section>

      {/* Corporate & Company Information Section */}
      <section id="corporate" className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-5">
        <div className="flex items-center gap-2 text-sky-700 font-bold text-xs uppercase tracking-wider">
          <ShieldCheck size={18} />
          <span>Corporate Governance &amp; Legal Entity</span>
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Company &amp; Legal Information
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Registered corporate entity operating under the laws of Nepal and Department of Commerce guidelines.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-1">
            <span className="text-gray-500 block text-[11px] font-semibold">Legal Entity Name</span>
            <span className="font-bold text-gray-900 text-sm">Gorkhacart Nepal Pvt. Ltd.</span>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-1">
            <span className="text-gray-500 block text-[11px] font-semibold">Company Registration</span>
            <span className="font-bold text-gray-900 text-sm font-mono">284910/080/081</span>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-1">
            <span className="text-gray-500 block text-[11px] font-semibold">Permanent Account No. (PAN)</span>
            <span className="font-bold text-gray-900 text-sm font-mono">120384747</span>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-1">
            <span className="text-gray-500 block text-[11px] font-semibold">Registered Office</span>
            <span className="font-bold text-gray-900 text-xs">Putalisadak, Ward 28, Kathmandu</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-100 text-xs text-gray-700 space-y-1">
          <p className="font-semibold text-sky-900">
            Statutory Compliance &amp; Consumer Protection
          </p>
          <p className="leading-relaxed text-[11px] text-gray-600">
            Gorkhacart adheres strictly to the Nepal Consumer Protection Act 2075, The Privacy Act 2075, and Electronic Transactions Act 2063. All commercial invoices are issued with legal VAT bills. For official legal, tax, or corporate correspondence, contact <a href="mailto:corporate@gorkhakart.com" className="font-bold text-sky-700 underline">corporate@gorkhakart.com</a>.
          </p>
        </div>
      </section>

      {/* Quick Action */}
      <div className="text-center pt-2">
        <Link
          href="/catalog"
          className="inline-block px-8 py-3.5 bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm rounded-xl transition-colors shadow-sm"
        >
          Explore Catalog & Deals
        </Link>
      </div>
    </div>
  );
}
