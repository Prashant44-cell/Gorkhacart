"use client";

import React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "rectangle" | "circle" | "text";
  width?: string | number;
  height?: string | number;
}

/**
 * Foundational Skeleton primitive with shimmer wave animation and reduced-motion fallback.
 */
export function Skeleton({
  variant = "rectangle",
  width,
  height,
  className = "",
  style,
  ...props
}: SkeletonProps): React.JSX.Element {
  const variantStyles = {
    rectangle: "rounded-md",
    circle: "rounded-full shrink-0",
    text: "h-4 w-full rounded",
  };

  const inlineStyles: React.CSSProperties = {
    ...(width !== undefined ? { width: typeof width === "number" ? `${width}px` : width } : {}),
    ...(height !== undefined ? { height: typeof height === "number" ? `${height}px` : height } : {}),
    ...style,
  };

  return (
    <div
      aria-hidden="true"
      className={`animate-shimmer bg-surface-secondary ${variantStyles[variant]} ${className}`}
      style={inlineStyles}
      {...props}
    />
  );
}

export interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

/**
 * TableSkeleton preset: renders header row and striped body rows.
 */
export function TableSkeleton({
  rows = 5,
  columns = 6,
  className = "",
}: TableSkeletonProps): React.JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading table data"
      className={`w-full overflow-hidden rounded-xl border border-border-default bg-surface-primary shadow-xs ${className}`}
    >
      <div className="flex items-center justify-between border-b border-border-default bg-surface-secondary px-4 py-3">
        <Skeleton variant="text" width={140} height={18} />
        <div className="flex gap-2">
          <Skeleton variant="rectangle" width={80} height={32} className="rounded-lg" />
          <Skeleton variant="rectangle" width={100} height={32} className="rounded-lg" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-default bg-surface-secondary">
              {Array.from({ length: columns }).map((_, cIdx) => (
                <th key={cIdx} className="px-4 py-3">
                  <Skeleton
                    variant="text"
                    width={cIdx === 0 ? "50%" : cIdx === columns - 1 ? "40%" : "70%"}
                    height={14}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {Array.from({ length: rows }).map((_, rIdx) => (
              <tr key={rIdx} className={rIdx % 2 === 1 ? "bg-surface-secondary" : ""}>
                {Array.from({ length: columns }).map((_, cIdx) => (
                  <td key={cIdx} className="px-4 py-3.5">
                    <Skeleton
                      variant="text"
                      width={cIdx === 0 ? "80%" : cIdx === 1 ? "95%" : cIdx === columns - 1 ? "50%" : "65%"}
                      height={14}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-border-default px-4 py-3">
        <Skeleton variant="text" width={120} height={14} />
        <div className="flex gap-1.5">
          <Skeleton variant="rectangle" width={32} height={32} className="rounded-md" />
          <Skeleton variant="rectangle" width={32} height={32} className="rounded-md" />
          <Skeleton variant="rectangle" width={32} height={32} className="rounded-md" />
        </div>
      </div>
    </div>
  );
}

export interface CardSkeletonProps {
  count?: number;
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
}

/**
 * CardSkeleton preset: responsive grid matching Gorkhacart ProductCard dimensions.
 */
export function CardSkeleton({
  count = 4,
  columns = 4,
  className = "",
}: CardSkeletonProps): React.JSX.Element {
  const colClasses: Record<number, string> = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
    5: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
    6: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6",
  };

  return (
    <div
      role="status"
      aria-label="Loading cards"
      className={`grid gap-4 ${colClasses[columns] || colClasses[4]} ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-xl border border-border-default bg-surface-primary shadow-xs"
        >
          {/* 1:1 Aspect ratio image container */}
          <div className="relative aspect-square w-full bg-surface-secondary">
            <Skeleton variant="rectangle" className="h-full w-full rounded-none" />
          </div>

          <div className="flex flex-1 flex-col p-3.5 space-y-2.5">
            {/* Category badge */}
            <Skeleton variant="rectangle" width={70} height={18} className="rounded-full" />

            {/* 2-line title */}
            <div className="space-y-1.5">
              <Skeleton variant="text" width="90%" height={14} />
              <Skeleton variant="text" width="60%" height={14} />
            </div>

            {/* Price pill & rating */}
            <div className="mt-auto flex items-center justify-between pt-2">
              <Skeleton variant="rectangle" width={85} height={22} className="rounded-md" />
              <Skeleton variant="rectangle" width={45} height={18} className="rounded-md" />
            </div>

            {/* CTA action button */}
            <Skeleton variant="rectangle" height={36} className="w-full rounded-lg mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export interface DashboardSkeletonProps {
  className?: string;
}

/**
 * DashboardSkeleton preset: 4 KPI metric cards, large analytics chart block, and recent orders table.
 */
export function DashboardSkeleton({ className = "" }: DashboardSkeletonProps): React.JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className={`space-y-6 ${className}`}
    >
      {/* 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between rounded-xl border border-border-default bg-surface-primary p-5 shadow-xs"
          >
            <div className="space-y-2 flex-1">
              <Skeleton variant="text" width={90} height={14} />
              <Skeleton variant="text" width={130} height={28} />
              <Skeleton variant="text" width={80} height={12} />
            </div>
            <Skeleton variant="circle" width={44} height={44} />
          </div>
        ))}
      </div>

      {/* Main Chart Area */}
      <div className="rounded-xl border border-border-default bg-surface-primary p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-border-subtle pb-4">
          <div className="space-y-1.5">
            <Skeleton variant="text" width={160} height={20} />
            <Skeleton variant="text" width={220} height={14} />
          </div>
          <div className="flex gap-2">
            <Skeleton variant="rectangle" width={80} height={32} className="rounded-lg" />
            <Skeleton variant="rectangle" width={80} height={32} className="rounded-lg" />
          </div>
        </div>
        <div className="pt-6">
          <Skeleton variant="rectangle" height={240} className="w-full rounded-lg" />
        </div>
      </div>

      {/* Recent Orders Table */}
      <TableSkeleton rows={5} columns={5} />
    </div>
  );
}

export interface ProfileSkeletonProps {
  className?: string;
}

/**
 * ProfileSkeleton preset: circular avatar, user details, tabs, and history card skeletons.
 */
export function ProfileSkeleton({ className = "" }: ProfileSkeletonProps): React.JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading profile"
      className={`space-y-6 max-w-4xl mx-auto ${className}`}
    >
      {/* Header Banner & Avatar */}
      <div className="overflow-hidden rounded-2xl border border-border-default bg-surface-primary shadow-xs">
        <div className="h-28 w-full bg-surface-secondary">
          <Skeleton variant="rectangle" className="h-full w-full rounded-none" />
        </div>
        <div className="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-12">
          <Skeleton
            variant="circle"
            width={88}
            height={88}
            className="border-4 border-surface-primary shadow-md"
          />
          <div className="space-y-2 flex-1 text-center sm:text-left">
            <Skeleton variant="text" width={180} height={24} className="mx-auto sm:mx-0" />
            <Skeleton variant="text" width={240} height={14} className="mx-auto sm:mx-0" />
          </div>
          <div className="flex gap-2">
            <Skeleton variant="rectangle" width={110} height={36} className="rounded-xl" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border-default pb-2">
        <Skeleton variant="rectangle" width={100} height={36} className="rounded-lg" />
        <Skeleton variant="rectangle" width={120} height={36} className="rounded-lg" />
        <Skeleton variant="rectangle" width={90} height={36} className="rounded-lg" />
      </div>

      {/* Activity Cards */}
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between rounded-xl border border-border-default bg-surface-primary p-4 shadow-xs"
          >
            <div className="flex items-center gap-3 flex-1">
              <Skeleton variant="circle" width={40} height={40} />
              <div className="space-y-1.5 flex-1 max-w-md">
                <Skeleton variant="text" width="60%" height={16} />
                <Skeleton variant="text" width="40%" height={12} />
              </div>
            </div>
            <Skeleton variant="rectangle" width={90} height={28} className="rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export interface FormSkeletonProps {
  fields?: number;
  className?: string;
}

/**
 * FormSkeleton preset: input labels, inputs, and action buttons.
 */
export function FormSkeleton({
  fields = 4,
  className = "",
}: FormSkeletonProps): React.JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading form"
      className={`rounded-xl border border-border-default bg-surface-primary p-6 shadow-xs space-y-5 ${className}`}
    >
      <div className="space-y-1.5 border-b border-border-subtle pb-3">
        <Skeleton variant="text" width={160} height={20} />
        <Skeleton variant="text" width={260} height={14} />
      </div>

      <div className="space-y-4">
        {Array.from({ length: fields }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <Skeleton variant="text" width={120} height={14} />
            <Skeleton variant="rectangle" height={42} className="w-full rounded-lg" />
            <Skeleton variant="text" width={180} height={10} />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border-subtle">
        <Skeleton variant="rectangle" width={80} height={38} className="rounded-lg" />
        <Skeleton variant="rectangle" width={120} height={38} className="rounded-lg" />
      </div>
    </div>
  );
}

export interface ListSkeletonProps {
  count?: number;
  className?: string;
}

/**
 * ListSkeleton preset: row items with leading avatar/icon, title, subtitle, and trailing pill badge.
 */
export function ListSkeleton({
  count = 5,
  className = "",
}: ListSkeletonProps): React.JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading list"
      className={`divide-y divide-border-subtle rounded-xl border border-border-default bg-surface-primary shadow-xs ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3.5 flex-1">
            <Skeleton variant="circle" width={38} height={38} />
            <div className="space-y-1.5 flex-1 max-w-sm">
              <Skeleton variant="text" width="75%" height={16} />
              <Skeleton variant="text" width="50%" height={12} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton variant="rectangle" width={75} height={24} className="rounded-full" />
            <Skeleton variant="rectangle" width={28} height={28} className="rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
