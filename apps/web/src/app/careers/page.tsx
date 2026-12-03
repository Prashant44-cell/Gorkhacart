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
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <Link href="/" className="hover:text-text-info flex items-center gap-1">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Home
        </Link>
        <span>/</span>
        <span className="text-text-primary font-semibold">Careers</span>
      </div>

      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-surface-info-soft text-text-info border border-border-default">
          <span aria-hidden="true">🚀</span> Join Our Mission
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-text-primary tracking-tight">
          Shape the Future of E-Commerce in Nepal
        </h1>
        <p className="text-xs sm:text-sm text-text-secondary">
          We are a team of builders, creators, and problem-solvers revolutionizing online commerce in Nepal.
        </p>
      </div>

      <div className="bg-surface-primary rounded-2xl border border-border-default shadow-sm p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-text-primary flex items-center gap-2 pb-3 border-b border-border-subtle">
          <Briefcase size={20} className="text-text-info" aria-hidden="true" />
          <span>Open Positions in Nepal</span>
        </h2>

        <div className="divide-y divide-border-subtle">
          {openings.map((job, idx) => (
            <div key={idx} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-text-primary">{job.title}</h3>
                <div className="flex items-center gap-3 text-xs text-text-secondary mt-1">
                  <span>{job.department}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={12} aria-hidden="true" /> {job.location}
                  </span>
                  <span>•</span>
                  <span className="text-text-success font-medium">{job.type}</span>
                </div>
              </div>
              <a
                href="mailto:careers@gorkhakart.com"
                className="px-4 py-2 bg-surface-info-soft hover:bg-accent-info text-text-info hover:text-text-inverse border border-border-default rounded-lg text-xs font-bold transition-colors self-start sm:self-auto"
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
