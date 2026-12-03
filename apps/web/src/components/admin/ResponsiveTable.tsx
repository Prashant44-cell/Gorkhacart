"use client";

import React from "react";
import { Inbox } from "lucide-react";

export interface ResponsiveTableColumn<T> {
  key: string;
  header: string;
  render?: (item: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  /** If true, this column provides the main title of the card in mobile view */
  isPrimary?: boolean;
  /** If true, this column renders as a top-right badge on the mobile card */
  isBadge?: boolean;
  /** Hide this column on mobile card stack */
  hideOnMobile?: boolean;
}

export interface ResponsiveTableProps<T> {
  data: T[];
  columns: ResponsiveTableColumn<T>[];
  keyExtractor: (item: T, index: number) => string;
  emptyMessage?: string;
  emptySubtitle?: string;
  renderActions?: (item: T, index: number) => React.ReactNode;
  actionsHeader?: string;
  isLoading?: boolean;
  className?: string;
}

export function ResponsiveTable<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage = "No records found",
  emptySubtitle = "There are no entries matching your current filters.",
  renderActions,
  actionsHeader = "Actions",
  isLoading = false,
  className = "",
}: ResponsiveTableProps<T>) {
  if (isLoading) {
    return (
      <div className="bg-surface-primary rounded-2xl border border-border-default p-8 text-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent-info border-t-transparent animate-spin mx-auto mb-3" />
        <p className="text-xs font-semibold text-text-secondary">Loading records...</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-surface-primary rounded-2xl border border-border-default p-10 text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-surface-secondary border border-border-default flex items-center justify-center text-text-muted mx-auto">
          <Inbox size={24} />
        </div>
        <h3 className="text-sm font-bold text-text-primary">{emptyMessage}</h3>
        <p className="text-xs text-text-secondary max-w-sm mx-auto">{emptySubtitle}</p>
      </div>
    );
  }

  const primaryCol = columns.find((c) => c.isPrimary) || columns[0];
  const badgeCol = columns.find((c) => c.isBadge);
  const bodyCols = columns.filter((c) => !c.hideOnMobile && c !== primaryCol && c !== badgeCol);

  return (
    <div className={`w-full ${className}`}>
      {/* ========================================================= */}
      {/* 1. Desktop High-Density Table View (Screen >= md)         */}
      {/* ========================================================= */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-border-default bg-surface-primary shadow-2xs">
        <table className="w-full text-left text-xs text-text-primary divide-y divide-border-default">
          <thead className="bg-surface-secondary text-text-secondary font-bold uppercase tracking-wider text-[11px]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3.5 ${col.headerClassName || ""} ${col.className || ""}`}
                >
                  {col.header}
                </th>
              ))}
              {renderActions && (
                <th
                  scope="col"
                  className="px-4 py-3.5 text-right font-bold tracking-wider"
                >
                  {actionsHeader}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle bg-surface-primary">
            {data.map((item, index) => {
              const key = keyExtractor(item, index);
              return (
                <tr
                  key={key}
                  className="hover:bg-surface-info-soft transition-colors group"
                >
                  {columns.map((col) => {
                    const value = col.render
                      ? col.render(item, index)
                      : (item as any)[col.key];

                    return (
                      <td
                        key={col.key}
                        className={`px-4 py-3.5 align-middle ${col.className || ""}`}
                      >
                        {value}
                      </td>
                    );
                  })}
                  {renderActions && (
                    <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                      {renderActions(item, index)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ========================================================= */}
      {/* 2. Mobile Touch-Optimized Card Stack View (Screen < md)   */}
      {/* ========================================================= */}
      <div className="md:hidden space-y-3.5" role="list" aria-label="Records list">
        {data.map((item, index) => {
          const key = keyExtractor(item, index);
          const primaryValue = primaryCol.render
            ? primaryCol.render(item, index)
            : (item as any)[primaryCol.key];
          const badgeValue = badgeCol
            ? badgeCol.render
              ? badgeCol.render(item, index)
              : (item as any)[badgeCol.key]
            : null;

          return (
            <div
              key={key}
              role="listitem"
              className="bg-surface-primary rounded-2xl border border-border-default p-4 shadow-2xs space-y-3"
            >
              {/* Card Top: Primary Title & Badge */}
              <div className="flex items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block mb-0.5">
                    {primaryCol.header}
                  </span>
                  <div className="font-bold text-sm text-text-primary truncate">
                    {primaryValue}
                  </div>
                </div>
                {badgeValue && (
                  <div className="shrink-0">{badgeValue}</div>
                )}
              </div>

              {/* Card Body: Key-Value Pairs Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {bodyCols.map((col) => {
                  const val = col.render
                    ? col.render(item, index)
                    : (item as any)[col.key];

                  return (
                    <div key={col.key} className="flex flex-col min-w-0">
                      <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-0.5">
                        {col.header}
                      </span>
                      <div className="text-xs text-text-primary font-medium break-words">
                        {val}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Card Actions Bar (Mobile Touch Target Standard: >=44px) */}
              {renderActions && (
                <div className="pt-2.5 border-t border-border-subtle flex flex-wrap gap-2 items-center justify-end">
                  {renderActions(item, index)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
