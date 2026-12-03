"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Eye,
  Search,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { TableSkeleton } from "./Skeleton";
import { EmptyState, NoResultsState } from "./States";

/**
 * CWE-1236 CSV Formula Injection Sanitizer.
 * Neutralizes potential formula execution prefixes (=, +, -, @, \t, \r)
 * by prepending a single quote before enclosing in double quotes.
 */
export function sanitizeCsvValue(val: unknown): string {
  if (val === null || val === undefined) return '""';
  let str = String(val);
  const trimmed = str.trim();
  if (/^[=+\-@\t\r]/.test(str) || /^[=+\-@\t\r]/.test(trimmed)) {
    str = `'` + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export type SortDirection = "asc" | "desc" | null;

export interface ColumnDef<T> {
  id?: string;
  key?: string;
  header: string | React.ReactNode | ((props: { column: ColumnDef<T> }) => React.ReactNode);
  accessorKey?: keyof T;
  accessor?: (row: T) => any;
  accessorFn?: (row: T) => any;
  cell?: (props: { row: T; value: any; index: number } | T, index?: number) => React.ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  align?: "left" | "center" | "right";
  width?: string | number;
  hidden?: boolean;
  enableHiding?: boolean;
  exportable?: boolean;
  exportFormatter?: (value: any, row: T) => string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  getRowId?: (row: T) => string;
  keyExtractor?: (row: T) => string;

  // Selection
  enableRowSelection?: boolean;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (selectedIds: Set<string>) => void;

  // Search
  searchable?: boolean;
  searchPlaceholder?: string;
  searchKeys?: (keyof T)[];
  searchQuery?: string;
  onSearchChange?: (query: string) => void;

  // Pagination
  paginated?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];

  // Column Visibility
  enableColumnVisibility?: boolean;

  // CSV Export
  enableCsvExport?: boolean;
  csvFilename?: string;
  exportFileName?: string;

  // States
  loading?: boolean;
  emptyState?: React.ReactNode;
  noResultsState?: React.ReactNode;

  // Styling & Events
  className?: string;
  rowClassName?: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
}

/**
 * Production-ready generic <T> DataTable with sorting, search, pagination,
 * column visibility toggle, row selection, and CWE-1236 sanitized CSV export.
 */
export function DataTable<T>({
  data,
  columns,
  getRowId,
  keyExtractor,
  enableRowSelection,
  selectable,
  selectedIds: controlledSelectedIds,
  onSelectionChange,
  searchable = true,
  searchPlaceholder = "Search records...",
  searchKeys,
  searchQuery: controlledSearch,
  onSearchChange,
  paginated = true,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  enableColumnVisibility = true,
  enableCsvExport = true,
  csvFilename,
  exportFileName,
  loading = false,
  emptyState,
  noResultsState,
  className = "",
  rowClassName,
  onRowClick,
}: DataTableProps<T>): React.JSX.Element {
  // Normalize row ID extractor
  const getId = useMemo(() => {
    if (getRowId) return getRowId;
    if (keyExtractor) return keyExtractor;
    return (row: any) => row.id || row._id || JSON.stringify(row);
  }, [getRowId, keyExtractor]);

  const isSelectionEnabled = Boolean(enableRowSelection || selectable);

  // Uncontrolled selection fallback
  const [internalSelectedIds, setInternalSelectedIds] = useState<Set<string>>(new Set());
  const selectedIds = controlledSelectedIds !== undefined ? controlledSelectedIds : internalSelectedIds;

  const handleSelectionUpdate = (newSelected: Set<string>) => {
    if (controlledSelectedIds === undefined) {
      setInternalSelectedIds(newSelected);
    }
    if (onSelectionChange) {
      onSelectionChange(newSelected);
    }
  };

  // Search state
  const [internalSearch, setInternalSearch] = useState("");
  const search = controlledSearch !== undefined ? controlledSearch : internalSearch;

  const handleSearchChange = (val: string) => {
    if (controlledSearch === undefined) {
      setInternalSearch(val);
    }
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  // Sort state
  const [sortColumnId, setSortColumnId] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Column visibility state
  const [hiddenColumnIds, setHiddenColumnIds] = useState<Set<string>>(() => {
    const hidden = new Set<string>();
    columns.forEach((col) => {
      const colId = col.id || col.key || (col.accessorKey as string);
      if (col.hidden && colId) {
        hidden.add(colId);
      }
    });
    return hidden;
  });

  const [isVisibilityDropdownOpen, setIsVisibilityDropdownOpen] = useState(false);
  const visibilityDropdownRef = useRef<HTMLDivElement>(null);

  // Close visibility dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        visibilityDropdownRef.current &&
        !visibilityDropdownRef.current.contains(e.target as Node)
      ) {
        setIsVisibilityDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Pagination state
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [currentPage, setCurrentPage] = useState(1);

  // Helper to extract value from row
  const getCellValue = (row: T, col: ColumnDef<T>): any => {
    if (col.accessorFn) return col.accessorFn(row);
    if (col.accessor) return col.accessor(row);
    if (col.accessorKey) return row[col.accessorKey];
    return null;
  };

  // Filtered data based on search
  const filteredData = useMemo(() => {
    if (!search || !search.trim()) return data;
    const query = search.trim().toLowerCase();

    return data.filter((row: any) => {
      if (searchKeys && searchKeys.length > 0) {
        return searchKeys.some((k) => {
          const val = row[k];
          return val !== null && val !== undefined && String(val).toLowerCase().includes(query);
        });
      }

      // Check all visible string/number columns
      return columns.some((col) => {
        const val = getCellValue(row, col);
        return val !== null && val !== undefined && String(val).toLowerCase().includes(query);
      });
    });
  }, [data, search, searchKeys, columns]);

  // Reset page when search or data length changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, pageSize]);

  // Sorted data
  const sortedData = useMemo(() => {
    if (!sortColumnId || !sortDirection) return filteredData;

    const activeCol = columns.find((c) => (c.id || c.key || c.accessorKey) === sortColumnId);
    if (!activeCol) return filteredData;

    return [...filteredData].sort((a, b) => {
      const valA = getCellValue(a, activeCol);
      const valB = getCellValue(b, activeCol);

      const isNullA = valA === null || valA === undefined;
      const isNullB = valB === null || valB === undefined;

      if (isNullA && isNullB) return 0;
      if (isNullA) return 1;
      if (isNullB) return -1;
      if (valA === valB) return 0;

      let comparison = 0;
      if (typeof valA === "number" && typeof valB === "number") {
        comparison = valA - valB;
      } else {
        comparison = String(valA).localeCompare(String(valB), undefined, { numeric: true });
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [filteredData, sortColumnId, sortDirection, columns]);

  // Paginated data
  const totalItems = sortedData.length;
  const totalPages = paginated ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedData = useMemo(() => {
    if (!paginated) return sortedData;
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, paginated, safeCurrentPage, pageSize]);

  // Visible columns
  const visibleColumns = useMemo(() => {
    return columns.filter((col) => {
      const id = col.id || col.key || (col.accessorKey as string);
      return !hiddenColumnIds.has(id);
    });
  }, [columns, hiddenColumnIds]);

  // Sorting cycle: null -> asc -> desc -> null
  const handleSort = (colId: string) => {
    if (sortColumnId !== colId) {
      setSortColumnId(colId);
      setSortDirection("asc");
    } else if (sortDirection === "asc") {
      setSortDirection("desc");
    } else if (sortDirection === "desc") {
      setSortColumnId(null);
      setSortDirection(null);
    }
  };

  // Master checkbox selection calculation
  const currentPageIds = useMemo(() => {
    return paginatedData.map(getId);
  }, [paginatedData, getId]);

  const isAllCurrentSelected = useMemo(() => {
    if (currentPageIds.length === 0) return false;
    return currentPageIds.every((id) => selectedIds.has(id));
  }, [currentPageIds, selectedIds]);

  const isSomeCurrentSelected = useMemo(() => {
    if (currentPageIds.length === 0) return false;
    const selectedCount = currentPageIds.filter((id) => selectedIds.has(id)).length;
    return selectedCount > 0 && selectedCount < currentPageIds.length;
  }, [currentPageIds, selectedIds]);

  // Indeterminate ref for master checkbox
  const masterCheckboxRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (masterCheckboxRef.current) {
      masterCheckboxRef.current.indeterminate = isSomeCurrentSelected;
    }
  }, [isSomeCurrentSelected]);

  const handleToggleSelectAll = () => {
    const next = new Set(selectedIds);
    if (isAllCurrentSelected) {
      currentPageIds.forEach((id) => next.delete(id));
    } else {
      currentPageIds.forEach((id) => next.add(id));
    }
    handleSelectionUpdate(next);
  };

  const handleToggleRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    handleSelectionUpdate(next);
  };

  // CSV Export with CWE-1236 Formula Neutralization
  const handleExportCsv = () => {
    const exportCols = visibleColumns.filter((c) => c.exportable !== false);
    const headers = exportCols.map((c) => {
      const headerText = typeof c.header === "string" ? c.header : (c.id || c.key || "");
      return sanitizeCsvValue(headerText);
    });

    const rows = sortedData.map((row) => {
      return exportCols
        .map((col) => {
          const raw = getCellValue(row, col);
          const formatted = col.exportFormatter ? col.exportFormatter(raw, row) : raw;
          return sanitizeCsvValue(formatted);
        })
        .join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const filename = csvFilename || exportFileName || `export_${new Date().toISOString().slice(0, 10)}.csv`;
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Render Loading Skeleton
  if (loading) {
    return <TableSkeleton rows={pageSize || 5} columns={columns.length + (isSelectionEnabled ? 1 : 0)} />;
  }

  // Render Full Empty State if zero raw data
  if (data.length === 0) {
    if (emptyState) return <>{emptyState}</>;
    return (
      <EmptyState
        title="No records available"
        description="There are currently no items in this data view."
      />
    );
  }

  const startIdx = (safeCurrentPage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalItems);

  return (
    <div className={`w-full space-y-3.5 ${className}`}>
      {/* Table Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        {searchable && (
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Search records"
              className="w-full rounded-xl border border-input-border bg-input-background pl-10 pr-9 py-2 text-sm text-text-primary shadow-2xs placeholder:text-placeholder-text focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/25"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Toolbar Actions: Column Visibility & Export */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {enableColumnVisibility && (
            <div className="relative" ref={visibilityDropdownRef}>
              <button
                type="button"
                onClick={() => setIsVisibilityDropdownOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-default bg-surface-primary px-3 py-2 text-xs font-medium text-text-primary shadow-2xs hover:bg-surface-secondary active:bg-surface-elevated transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
                Columns
              </button>

              {isVisibilityDropdownOpen && (
                <div className="absolute right-0 mt-2 z-30 w-52 rounded-xl border border-border-default bg-surface-elevated p-2 shadow-xl">
                  <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    Toggle Columns
                  </div>
                  <div className="mt-1 max-h-56 overflow-y-auto space-y-1">
                    {columns.map((col) => {
                      const colId = col.id || col.key || (col.accessorKey as string);
                      if (!colId || col.enableHiding === false) return null;
                      const headerTitle =
                        typeof col.header === "string" ? col.header : colId;
                      const isChecked = !hiddenColumnIds.has(colId);

                      return (
                        <label
                          key={colId}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-text-primary hover:bg-surface-secondary cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setHiddenColumnIds((prev) => {
                                const next = new Set(prev);
                                if (isChecked) {
                                  // Keep at least one column visible
                                  if (columns.length - next.size > 1) {
                                    next.add(colId);
                                  }
                                } else {
                                  next.delete(colId);
                                }
                                return next;
                              });
                            }}
                            className="h-3.5 w-3.5 rounded border-input-border text-text-accent focus:ring-focus-ring"
                          />
                          <span className="truncate">{headerTitle}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {enableCsvExport && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-default bg-surface-primary px-3 py-2 text-xs font-medium text-text-primary shadow-2xs hover:bg-surface-secondary active:bg-surface-elevated transition-colors cursor-pointer"
              title="Export sanitized CSV"
            >
              <Download className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
              Export
            </button>
          )}
        </div>
      </div>

      {/* Main Table Container */}
      <div className="overflow-hidden rounded-xl border border-border-default bg-surface-primary shadow-xs">
        {filteredData.length === 0 ? (
          noResultsState ? (
            <>{noResultsState}</>
          ) : (
            <NoResultsState
              query={search}
              onClearFilters={() => handleSearchChange("")}
              clearLabel="Clear search"
            />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              {/* Header */}
              <thead>
                <tr className="border-b border-border-default bg-surface-secondary text-text-secondary">
                  {/* Select All Checkbox */}
                  {isSelectionEnabled && (
                    <th className="w-10 px-4 py-3 text-center">
                      <input
                        ref={masterCheckboxRef}
                        type="checkbox"
                        checked={isAllCurrentSelected}
                        onChange={handleToggleSelectAll}
                        aria-label="Select all rows"
                        className="h-4 w-4 rounded border-input-border text-text-accent focus:ring-focus-ring cursor-pointer"
                      />
                    </th>
                  )}

                  {visibleColumns.map((col) => {
                    const colId = col.id || col.key || (col.accessorKey as string);
                    const isSorted = sortColumnId === colId;
                    const canSort = col.sortable !== false;
                    const alignClass =
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left";

                    const headerContent =
                      typeof col.header === "function"
                        ? col.header({ column: col })
                        : col.header;

                    return (
                      <th
                        key={colId}
                        style={{ width: col.width }}
                        className={`px-4 py-3 font-semibold text-text-primary ${alignClass}`}
                      >
                        {canSort ? (
                          <button
                            type="button"
                            onClick={() => handleSort(colId)}
                            className={`inline-flex items-center gap-1.5 hover:text-text-info transition-colors cursor-pointer ${alignClass === "text-right" ? "ml-auto" : ""}`}
                          >
                            <span>{headerContent}</span>
                            {isSorted ? (
                              sortDirection === "asc" ? (
                                <ArrowUp className="h-3.5 w-3.5 text-text-accent stroke-[2.5]" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 text-text-accent stroke-[2.5]" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3.5 w-3.5 text-text-muted opacity-70 hover:opacity-100" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          headerContent
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              {/* Body */}
              <tbody className="divide-y divide-border-subtle text-text-primary">
                {paginatedData.map((row, index) => {
                  const rowId = getId(row);
                  const isRowSelected = selectedIds.has(rowId);
                  const customRowClass = rowClassName ? rowClassName(row, index) : "";

                  return (
                    <tr
                      key={rowId}
                      onClick={() => onRowClick && onRowClick(row)}
                      className={`transition-colors ${
                        isRowSelected ? "bg-surface-accent-soft" : "hover:bg-surface-secondary"
                      } ${onRowClick ? "cursor-pointer" : ""} ${customRowClass}`}
                    >
                      {/* Row Checkbox */}
                      {isSelectionEnabled && (
                        <td
                          className="w-10 px-4 py-3 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isRowSelected}
                            onChange={(e) => handleToggleRow(rowId, e as any)}
                            aria-label={`Select row ${rowId}`}
                            className="h-4 w-4 rounded border-input-border text-text-accent focus:ring-focus-ring cursor-pointer"
                          />
                        </td>
                      )}

                      {/* Data Cells */}
                      {visibleColumns.map((col) => {
                        const colId = col.id || col.key || (col.accessorKey as string);
                        const rawVal = getCellValue(row, col);
                        const alignClass =
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left";

                        let renderedCell: React.ReactNode = rawVal;
                        if (col.cell) {
                          // Support both cell({ row, value, index }) and cell(row, index)
                          try {
                            renderedCell = (col.cell as any)({ row, value: rawVal, index });
                          } catch {
                            renderedCell = (col.cell as any)(row, index);
                          }
                        }

                        return (
                          <td
                            key={colId}
                            className={`px-4 py-3.5 align-middle ${alignClass}`}
                          >
                            {renderedCell !== null && renderedCell !== undefined
                              ? renderedCell
                              : <span className="text-text-muted">—</span>}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {paginated && filteredData.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border-default px-4 py-3 bg-surface-secondary text-xs text-text-secondary">
            {/* Range info */}
            <div>
              Showing <span className="font-semibold text-text-primary">{startIdx + 1}</span> to{" "}
              <span className="font-semibold text-text-primary">{endIdx}</span> of{" "}
              <span className="font-semibold text-text-primary">{totalItems}</span> entries
              {selectedIds.size > 0 && (
                <span className="ml-2 font-medium text-text-accent">
                  ({selectedIds.size} selected)
                </span>
              )}
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-4">
              {/* Page Size Selector */}
              <div className="flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  aria-label="Rows per page"
                  className="rounded-lg border border-input-border bg-input-background px-2 py-1 text-xs text-text-primary shadow-2xs focus:border-focus-ring focus:outline-none"
                >
                  {pageSizeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={safeCurrentPage === 1}
                  aria-label="First page"
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-elevated disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safeCurrentPage === 1}
                  aria-label="Previous page"
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-elevated disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>

                <span className="px-2 font-medium text-text-primary">
                  Page {safeCurrentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safeCurrentPage === totalPages}
                  aria-label="Next page"
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-elevated disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={safeCurrentPage === totalPages}
                  aria-label="Last page"
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-elevated disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronsRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
