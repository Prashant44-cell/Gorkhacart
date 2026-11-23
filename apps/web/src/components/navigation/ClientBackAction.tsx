"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

interface ClientBackActionProps {
  className?: string;
  label?: string;
}

export function ClientBackAction({
  className = "",
  label = "Go Back to Previous Page",
}: ClientBackActionProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white border border-gray-300 hover:border-sky-500 hover:text-sky-600 text-gray-700 text-sm font-bold shadow-2xs transition-all active:scale-[0.98] min-h-[44px] ${className}`}
      aria-label={label}
    >
      <ArrowLeft size={16} />
      <span>{label}</span>
    </button>
  );
}
