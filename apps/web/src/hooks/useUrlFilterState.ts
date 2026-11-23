"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

export interface FilterFieldConfig {
  key: string;
  type: "string" | "number" | "array" | "range" | "boolean";
  defaultValue?: any;
}

export interface UseUrlFilterStateOptions {
  fields: FilterFieldConfig[];
  debounceMs?: number; // default 300ms
  replace?: boolean; // use router.replace instead of router.push (default true to avoid bloated history)
}

export interface UseUrlFilterStateReturn {
  filters: Record<string, any>;
  setFilter: (key: string, value: any) => void;
  setFilters: (newFilters: Record<string, any>) => void;
  resetFilter: (key: string) => void;
  resetAllFilters: () => void;
  activeFilterCount: number;
}

/**
 * Parses a string URL parameter value into the specified typed representation.
 */
function parseParamValue(raw: string | null, config: FilterFieldConfig): any {
  if (raw === null || raw === undefined) {
    return config.defaultValue !== undefined
      ? config.defaultValue
      : config.type === "array"
      ? []
      : config.type === "boolean"
      ? false
      : config.type === "number"
      ? undefined
      : "";
  }

  switch (config.type) {
    case "number": {
      const num = Number(raw);
      return Number.isNaN(num) ? config.defaultValue : num;
    }
    case "boolean": {
      return raw === "true" || raw === "1";
    }
    case "array": {
      return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    case "range": {
      // Expecting "min-max" e.g. "100-5000"
      const parts = raw.split("-");
      return [
        parts[0] ? Number(parts[0]) : undefined,
        parts[1] ? Number(parts[1]) : undefined,
      ];
    }
    case "string":
    default:
      return raw;
  }
}

/**
 * Serializes a typed filter value into a URL query parameter string.
 */
function serializeParamValue(val: any, config: FilterFieldConfig): string | null {
  if (val === null || val === undefined) return null;

  switch (config.type) {
    case "array": {
      if (Array.isArray(val) && val.length > 0) {
        return val.join(",");
      }
      return null;
    }
    case "range": {
      if (Array.isArray(val) && (val[0] !== undefined || val[1] !== undefined)) {
        return `${val[0] ?? ""}-${val[1] ?? ""}`;
      }
      return null;
    }
    case "boolean": {
      return val ? "true" : null;
    }
    case "string": {
      const str = String(val).trim();
      return str.length > 0 ? str : null;
    }
    case "number": {
      return val !== undefined && !Number.isNaN(val) ? String(val) : null;
    }
    default: {
      const str = String(val).trim();
      return str.length > 0 ? str : null;
    }
  }
}

/**
 * Deep-linking bi-directional filter state hook synchronized with Next.js URL query params.
 */
export function useUrlFilterState({
  fields,
  debounceMs = 300,
  replace = true,
}: UseUrlFilterStateOptions): UseUrlFilterStateReturn {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams?.toString() || "";
  const searchParamsStringRef = useRef(searchParamsString);

  useEffect(() => {
    searchParamsStringRef.current = searchParamsString;
  }, [searchParamsString]);

  // Field lookup map
  const fieldMap = useMemo(() => {
    const map = new Map<string, FilterFieldConfig>();
    fields.forEach((f) => map.set(f.key, f));
    return map;
  }, [fields]);

  // Read initial filter values from URL searchParams string
  const getInitialFilters = useCallback((): Record<string, any> => {
    const params = new URLSearchParams(searchParamsStringRef.current);
    const result: Record<string, any> = {};
    fields.forEach((f) => {
      const raw = params.get(f.key);
      result[f.key] = parseParamValue(raw, f);
    });
    return result;
  }, [fields]);

  const [filters, setFiltersState] = useState<Record<string, any>>(getInitialFilters);
  const filtersRef = useRef<Record<string, any>>(filters);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync internal state when external URL searchParams changes
  useEffect(() => {
    const fresh = getInitialFilters();
    filtersRef.current = fresh;
    setFiltersState(fresh);
  }, [searchParamsString, getInitialFilters]);

  // Push filter state updates to URL
  const pushToUrl = useCallback(
    (newFilters: Record<string, any>) => {
      if (!pathname || !router) return;

      const baseSearch =
        typeof window !== "undefined" && window.location.search
          ? window.location.search
          : searchParamsStringRef.current;

      const currentParams = new URLSearchParams(baseSearch);

      fields.forEach((f) => {
        const val = newFilters[f.key];
        const isDefault =
          f.defaultValue !== undefined &&
          JSON.stringify(val) === JSON.stringify(f.defaultValue);

        const serialized = serializeParamValue(val, f);

        if (serialized === null || isDefault) {
          currentParams.delete(f.key);
        } else {
          currentParams.set(f.key, serialized);
        }
      });

      const queryString = currentParams.toString();
      searchParamsStringRef.current = queryString;
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

      if (replace) {
        router.replace(targetUrl, { scroll: false });
      } else {
        router.push(targetUrl, { scroll: false });
      }
    },
    [pathname, router, fields, replace]
  );

  const setFilter = useCallback(
    (key: string, value: any) => {
      setFiltersState((prev) => {
        const updated = { ...prev, [key]: value };
        filtersRef.current = updated;

        const config = fieldMap.get(key);
        const shouldDebounce = config?.type === "string" && debounceMs > 0;

        if (shouldDebounce) {
          if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
          }
          debounceTimerRef.current = setTimeout(() => {
            pushToUrl(filtersRef.current);
          }, debounceMs);
        } else {
          pushToUrl(updated);
        }

        return updated;
      });
    },
    [fieldMap, debounceMs, pushToUrl]
  );

  const setFilters = useCallback(
    (newFilters: Record<string, any>) => {
      setFiltersState((prev) => {
        const updated = { ...prev, ...newFilters };
        filtersRef.current = updated;
        pushToUrl(updated);
        return updated;
      });
    },
    [pushToUrl]
  );

  const resetFilter = useCallback(
    (key: string) => {
      const config = fieldMap.get(key);
      const defaultVal = config ? parseParamValue(null, config) : "";
      setFilter(key, defaultVal);
    },
    [fieldMap, setFilter]
  );

  const resetAllFilters = useCallback(() => {
    const resetValues: Record<string, any> = {};
    fields.forEach((f) => {
      resetValues[f.key] = parseParamValue(null, f);
    });
    filtersRef.current = resetValues;
    setFiltersState(resetValues);
    pushToUrl(resetValues);
  }, [fields, pushToUrl]);

  // Count active filters (differing from default or non-empty)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    fields.forEach((f) => {
      const val = filters[f.key];
      if (val === undefined || val === null) return;
      if (f.defaultValue !== undefined) {
        if (JSON.stringify(val) !== JSON.stringify(f.defaultValue)) {
          count++;
        }
      } else {
        if (Array.isArray(val) && val.length > 0) count++;
        else if (typeof val === "string" && val.trim().length > 0) count++;
        else if (typeof val === "boolean" && val) count++;
        else if (typeof val === "number" && !Number.isNaN(val)) count++;
      }
    });
    return count;
  }, [fields, filters]);

  // Clean up debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    filters,
    setFilter,
    setFilters,
    resetFilter,
    resetAllFilters,
    activeFilterCount,
  };
}
