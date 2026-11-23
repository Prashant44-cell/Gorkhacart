import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Briefcase, MapPin, Zap } from "lucide-react";

export const metadata: Metadata = {
  title: "Careers at Gorkhacart | Tech & Ops Jobs in Nepal 🇳🇵",
  description: "Explore tech, operations, and merchant acquisition careers at Gorkhacart Nepal. Join our team transforming e-commerce across Kathmandu and Nepal.",
  alternates: {
    canonical: "/careers",
  },
};

export default function CareersPage() {
  const openings = [
    {
      title: "Senior Full-Stack Engineer (Next.js / Node.js)",
      department: "Engineering",
      location: "Kathmandu / Hybrid",
      type: "Full-Time",
    },
    {
      title: "Merchant Growth & Seller Onboarding Lead",
      department: "Merchant Operations",
      location: "Kathmandu Valley",
      type: "Full-Time",
    },
    {
      title: "Logistics & Fulfillment Hub Coordinator",
      department: "Supply Chain",
      location: "Pokhara / Kathmandu",
      type: "Full-Time",
    },
    {
      title: "Customer Support Specialist (Nepali & English)",
      department: "Customer Experience",
      location: "Kathmandu / Remote Nepal",
      type: "Full-Time",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6 space-y-10">
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-sky-600 flex items-center gap-1">
          <ArrowLeft size={14} /> Back to Home
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-semibold">Careers</span>
      </div>

      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
          <span>🚀</span> Join Our Mission
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
          Shape the Future of E-Commerce in Nepal
        </h1>
        <p className="text-xs sm:text-sm text-gray-600">
          We are a team of builders, creators, and problem-solvers revolutionizing online commerce in Nepal.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 pb-3 border-b border-gray-100">
          <Briefcase size={20} className="text-sky-600" />
          <span>Open Positions in Nepal</span>
        </h2>

        <div className="divide-y divide-gray-100">
          {openings.map((job, idx) => (
            <div key={idx} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900">{job.title}</h3>
                <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                  <span>{job.department}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={12} /> {job.location}
                  </span>
                  <span>•</span>
                  <span className="text-emerald-700 font-medium">{job.type}</span>
                </div>
              </div>
              <a
                href="mailto:careers@gorkhakart.com"
                className="px-4 py-2 bg-sky-50 hover:bg-sky-500 text-sky-700 hover:text-white border border-sky-200 hover:border-sky-500 rounded-lg text-xs font-bold transition-colors self-start sm:self-auto"
              >
                Apply via Email
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
