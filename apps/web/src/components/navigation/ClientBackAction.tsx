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
      className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-surface-primary border border-border-default hover:border-accent-info hover:text-text-info text-text-primary text-sm font-bold shadow-2xs transition-all active:scale-[0.98] min-h-[44px] ${className}`}
      aria-label={label}
    >
      <ArrowLeft size={16} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
