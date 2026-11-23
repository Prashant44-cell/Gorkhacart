/**
 * GorkhaKart Behavioral Contract Engines
 * Pure, authoritative models implementing the exact behavior of Features 1-20
 * for requirement-driven, opaque-box E2E testing.
 */

// Helper: Deep Clone
export function deepClone(obj) {
  if (obj === null || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(deepClone);
  const copy = {};
  for (const key of Object.keys(obj)) {
    copy[key] = deepClone(obj[key]);
  }
  return copy;
}

// Helper: Deep Equal
export function deepEqual(a, b) {
  if (a === b) return true;
  if (a === null || typeof a !== "object" || b === null || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    if (!keysB.includes(k) || !deepEqual(a[k], b[k])) return false;
  }
  return true;
}

// Feature 1: Optimistic UI Updates
export function createOptimisticStateStore(initialState) {
  let state = deepClone(initialState);
  let snapshot = deepClone(initialState);
  let pendingItems = new Set();
  let status = "idle"; // idle | pending | success | error

  return {
    getState: () => deepClone(state),
    isItemPending: (itemId) => pendingItems.has(itemId),
    getStatus: () => status,
    async mutate({ itemId, optimisticUpdate, serverOperation, onRollback }) {
      // 1. Snapshot previous state
      snapshot = deepClone(state);
      status = "pending";
      if (itemId) pendingItems.add(itemId);

      // 2. Apply optimistic update immediately
      state = optimisticUpdate(deepClone(state));

      // 3. Perform server operation
      try {
        const result = await serverOperation();
        status = "success";
        if (itemId) pendingItems.delete(itemId);
        return result;
      } catch (err) {
        // 4. Automatic rollback on error
        state = deepClone(snapshot);
        status = "error";
        if (itemId) pendingItems.delete(itemId);
        if (onRollback) onRollback(err, state);
        throw err;
      }
    },
  };
}

// Feature 2: Skeleton Loaders
export function createSkeletonDescriptor(variant, options = {}) {
  const count = options.count ?? 3;
  const shimmerClass = "animate-shimmer bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200";
  const aria = { "aria-busy": "true", "aria-hidden": "true" };

  switch (variant) {
    case "table":
      return {
        variant: "table",
        rows: count,
        columns: options.columns ?? 5,
        shimmerClass,
        aria,
        renderNodes: Array.from({ length: count }, (_, r) => ({
          type: "row",
          cells: Array.from({ length: options.columns ?? 5 }, (_, c) => ({
            type: "cell",
            height: "h-4",
            width: c === 0 ? "w-1/4" : "w-1/6",
          })),
        })),
      };
    case "card":
      return {
        variant: "card",
        count,
        shimmerClass,
        aria,
        elements: ["avatar", "title", "description", "footer"],
      };
    case "form":
      return {
        variant: "form",
        fields: count,
        shimmerClass,
        aria,
        hasLabels: true,
        hasInputBoxes: true,
      };
    case "dashboard":
      return {
        variant: "dashboard",
        kpiCards: 4,
        chartBoxes: 2,
        shimmerClass,
        aria,
      };
    case "profile":
      return {
        variant: "profile",
        avatarSize: "w-20 h-20",
        bioLines: 3,
        shimmerClass,
        aria,
      };
    default:
      return {
        variant: "list",
        count,
        shimmerClass,
        aria,
      };
  }
}

// Feature 3: Global Command Palette
export function createCommandPaletteEngine(commands = [], userRole = "customer") {
  let isOpen = false;
  let query = "";
  let selectedIndex = 0;
  let recentCommands = [];

  const filterByRole = (cmd) => {
    if (!cmd.roles || cmd.roles.length === 0) return true;
    return cmd.roles.includes(userRole);
  };

  return {
    isOpen: () => isOpen,
    toggle: () => { isOpen = !isOpen; if (!isOpen) query = ""; },
    open: () => { isOpen = true; },
    close: () => { isOpen = false; query = ""; selectedIndex = 0; },
    setQuery: (q) => { query = q; selectedIndex = 0; },
    getQuery: () => query,
    getRecent: () => [...recentCommands],
    getFilteredCommands: () => {
      const allowed = commands.filter(filterByRole);
      if (!query.trim()) return allowed;
      const lower = query.toLowerCase();
      return allowed.filter(
        (c) =>
          c.title.toLowerCase().includes(lower) ||
          (c.keywords && c.keywords.some((k) => k.toLowerCase().includes(lower)))
      );
    },
    executeCommand: (cmdId) => {
      const cmd = commands.find((c) => c.id === cmdId);
      if (!cmd || !filterByRole(cmd)) return false;
      // Track in recents
      recentCommands = [cmd.title, ...recentCommands.filter((t) => t !== cmd.title)].slice(0, 5);
      isOpen = false;
      if (cmd.action) cmd.action();
      return true;
    },
    onKeyDown: (key) => {
      if (key === "Escape") {
        isOpen = false;
        return true;
      }
      return false;
    },
  };
}

// Feature 4: Persistent Sidebar Navigation
export function createSidebarEngine(initialCollapsed = false, initialPath = "/admin", userRole = "admin") {
  let isCollapsed = initialCollapsed;
  let currentPath = initialPath;
  let isMobileDrawerOpen = false;

  const navItems = [
    { title: "Dashboard", path: "/admin", icon: "LayoutDashboard", minRole: "admin" },
    { title: "Products", path: "/admin/products", icon: "Package", minRole: "admin" },
    { title: "Orders", path: "/admin?tab=orders", icon: "ShoppingCart", minRole: "admin" },
    { title: "Delivery Partners", path: "/admin/delivery-partners", icon: "Truck", minRole: "admin" },
    { title: "Database Health", path: "/admin?tab=database", icon: "Database", minRole: "admin" },
  ];

  return {
    isCollapsed: () => isCollapsed,
    toggleCollapse: () => { isCollapsed = !isCollapsed; return isCollapsed; },
    isMobileOpen: () => isMobileDrawerOpen,
    openMobile: () => { isMobileDrawerOpen = true; },
    closeMobile: () => { isMobileDrawerOpen = false; },
    setPath: (path) => {
      currentPath = path;
      isMobileDrawerOpen = false; // Auto-close drawer on route change
    },
    getActivePath: () => currentPath,
    isStorefrontChromeSuppressed: (path = currentPath) =>
      path === "/admin" || path.startsWith("/admin/") || path.startsWith("/admin?"),
    getVisibleNavItems: () => navItems.filter((i) => i.minRole === userRole || userRole === "admin"),
    getTooltipFor: (itemTitle) => isCollapsed ? itemTitle : null,
  };
}

// Feature 5: Proper Loading, Empty & No-Result States
export function createUiStateResolver({ loading, error, data, filterActive }) {
  if (loading) {
    return {
      state: "loading",
      title: "Loading data...",
      showSpinner: true,
      hasAction: false,
    };
  }
  if (error) {
    return {
      state: "error",
      title: "Failed to load data",
      message: typeof error?.message === "string" ? error.message : String(error),
      hasAction: true,
      actionType: "retry",
      actionLabel: "Try Again",
    };
  }
  if (!data || data.length === 0) {
    if (filterActive) {
      return {
        state: "no-results",
        title: "No results found",
        message: "No items match your active filters or search terms.",
        hasAction: true,
        actionType: "clear-filters",
        actionLabel: "Clear Filters",
      };
    }
    return {
      state: "empty",
      title: "No items yet",
      message: "Get started by adding your first record.",
      hasAction: true,
      actionType: "create",
      actionLabel: "Create New",
    };
  }
  return {
    state: "content",
    data,
    hasAction: false,
  };
}

// Feature 6: Autosave Functionality
export function createAutosaveEngine({ initialData, onSave, debounceMs = 1500, storageKey }) {
  let savedData = deepClone(initialData);
  let currentData = deepClone(initialData);
  let status = "idle"; // idle | dirty | saving | saved | error
  let timerId = null;
  let mockStorage = {};

  const checkDirty = () => !deepEqual(savedData, currentData);

  const triggerSave = async () => {
    if (!checkDirty()) {
      status = "idle";
      return;
    }
    status = "saving";
    try {
      await onSave(deepClone(currentData));
      savedData = deepClone(currentData);
      status = "saved";
      if (storageKey) delete mockStorage[storageKey];
    } catch (err) {
      status = "error";
      throw err;
    }
  };

  return {
    getData: () => deepClone(currentData),
    getStatus: () => status,
    isDirty: checkDirty,
    canNavigateSafely: () => !checkDirty() && status !== "saving",
    updateData: (newData) => {
      currentData = deepClone(newData);
      if (checkDirty()) {
        status = "dirty";
        if (storageKey) mockStorage[storageKey] = JSON.stringify(currentData);
        if (timerId) clearTimeout(timerId);
        timerId = setTimeout(async () => {
          await triggerSave();
        }, debounceMs);
      } else {
        status = "idle";
        if (timerId) clearTimeout(timerId);
      }
    },
    flushSaveNow: async () => {
      if (timerId) clearTimeout(timerId);
      await triggerSave();
    },
    recoverFromDraft: () => {
      if (storageKey && mockStorage[storageKey]) {
        currentData = JSON.parse(mockStorage[storageKey]);
        status = "dirty";
        return true;
      }
      return false;
    },
  };
}

// Feature 7: Debouncing
export function createDebounceEngine(fn, delayMs = 300, options = {}) {
  let timer = null;
  let lastArgs = null;
  let callCount = 0;
  const { leading = false, trailing = true } = options;

  const invoke = () => {
    if (lastArgs) {
      fn(...lastArgs);
      callCount++;
      lastArgs = null;
    }
  };

  const debounced = (...args) => {
    lastArgs = args;
    const isFirstCall = !timer && leading;

    if (timer) clearTimeout(timer);

    if (isFirstCall) {
      invoke();
    }

    timer = setTimeout(() => {
      timer = null;
      if (trailing && !isFirstCall) {
        invoke();
      }
    }, delayMs);
  };

  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    lastArgs = null;
  };

  debounced.flush = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
      invoke();
    }
  };

  debounced.getCallCount = () => callCount;

  return debounced;
}

// Feature 8: Throttling
export function createThrottleEngine(fn, intervalMs = 100) {
  let lastExecTime = 0;
  let trailingTimer = null;
  let lastArgs = null;
  let callCount = 0;

  const throttled = (...args) => {
    const now = Date.now();
    lastArgs = args;

    if (now - lastExecTime >= intervalMs) {
      if (trailingTimer) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
      lastExecTime = now;
      fn(...args);
      callCount++;
    } else if (!trailingTimer) {
      // trailing edge execution
      const remaining = intervalMs - (now - lastExecTime);
      trailingTimer = setTimeout(() => {
        trailingTimer = null;
        lastExecTime = Date.now();
        if (lastArgs) {
          fn(...lastArgs);
          callCount++;
        }
      }, remaining);
    }
  };

  throttled.getCallCount = () => callCount;
  throttled.cancel = () => {
    if (trailingTimer) clearTimeout(trailingTimer);
    trailingTimer = null;
  };

  return throttled;
}

// Feature 9: Smart Form Validation
export function createFormValidationEngine(schemaRules) {
  let values = {};
  let errors = {};
  let touched = {};

  const validateField = (field, val) => {
    const rule = schemaRules[field];
    if (!rule) return null;
    if (rule.required && (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0))) {
      return rule.requiredMessage || `${field} is required`;
    }
    if (rule.minLength && typeof val === "string" && val.length < rule.minLength) {
      return `${field} must be at least ${rule.minLength} characters`;
    }
    if (rule.min && typeof val === "number" && val < rule.min) {
      return `${field} must be at least ${rule.min}`;
    }
    if (rule.pattern && typeof val === "string" && !rule.pattern.test(val)) {
      return rule.patternMessage || `${field} is invalid`;
    }
    return null;
  };

  return {
    setValues: (newVals) => { values = { ...values, ...newVals }; },
    touchField: (field) => {
      touched[field] = true;
      const err = validateField(field, values[field]);
      if (err) errors[field] = err;
      else delete errors[field];
    },
    validateAll: () => {
      errors = {};
      const fields = Object.keys(schemaRules);
      for (const f of fields) {
        touched[f] = true;
        const err = validateField(f, values[f]);
        if (err) errors[f] = err;
      }
      return Object.keys(errors).length === 0;
    },
    getErrors: () => ({ ...errors }),
    getFirstInvalidField: () => {
      const fields = Object.keys(schemaRules);
      for (const f of fields) {
        if (errors[f]) return f;
      }
      return null;
    },
    isValid: () => Object.keys(errors).length === 0,
    isFieldTouched: (field) => !!touched[field],
  };
}

// Feature 10: Bulk Actions on Lists
export function createBulkListEngine(items = []) {
  let selectedIds = new Set();

  return {
    getSelectedIds: () => Array.from(selectedIds),
    getSelectedCount: () => selectedIds.size,
    isItemSelected: (id) => selectedIds.has(id),
    toggleItem: (id) => {
      if (selectedIds.has(id)) selectedIds.delete(id);
      else selectedIds.add(id);
    },
    selectAll: () => {
      selectedIds = new Set(items.map((i) => i.id));
    },
    deselectAll: () => {
      selectedIds.clear();
    },
    getMasterCheckboxState: () => {
      if (selectedIds.size === 0) return "unchecked";
      if (selectedIds.size === items.length) return "checked";
      return "indeterminate";
    },
    isActionBarVisible: () => selectedIds.size > 0,
    batchUpdateStatus: (newStatus) => {
      const updated = items.map((item) =>
        selectedIds.has(item.id) ? { ...item, status: newStatus } : item
      );
      selectedIds.clear();
      return updated;
    },
    batchDelete: () => {
      const remaining = items.filter((item) => !selectedIds.has(item.id));
      selectedIds.clear();
      return remaining;
    },
  };
}

// Feature 11: Reusable Data Table
export function createDataTableEngine(data = [], columns = [], pageSize = 10) {
  let currentPage = 1;
  let sortColumn = null;
  let sortDirection = "asc"; // "asc" | "desc"
  let visibleColumns = new Set(columns.map((c) => c.key));
  let searchQuery = "";

  return {
    setPage: (p) => { currentPage = p; },
    getPage: () => currentPage,
    setSort: (colKey) => {
      if (sortColumn === colKey) {
        sortDirection = sortDirection === "asc" ? "desc" : "asc";
      } else {
        sortColumn = colKey;
        sortDirection = "asc";
      }
    },
    getSort: () => ({ column: sortColumn, direction: sortDirection }),
    toggleColumnVisibility: (colKey) => {
      if (visibleColumns.has(colKey)) visibleColumns.delete(colKey);
      else visibleColumns.add(colKey);
    },
    getVisibleColumns: () => columns.filter((c) => visibleColumns.has(c.key)),
    setSearch: (q) => { searchQuery = q; currentPage = 1; },
    getProcessedData: () => {
      let filtered = [...data];
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter((row) =>
          columns.some((col) => {
            const val = col.accessor ? col.accessor(row) : row[col.key];
            return String(val ?? "").toLowerCase().includes(q);
          })
        );
      }
      if (sortColumn) {
        filtered.sort((a, b) => {
          const valA = a[sortColumn];
          const valB = b[sortColumn];
          if (valA < valB) return sortDirection === "asc" ? -1 : 1;
          if (valA > valB) return sortDirection === "asc" ? 1 : -1;
          return 0;
        });
      }
      const totalItems = filtered.length;
      const totalPages = Math.ceil(totalItems / pageSize) || 1;
      const startIndex = (currentPage - 1) * pageSize;
      const sliced = filtered.slice(startIndex, startIndex + pageSize);

      return {
        rows: sliced,
        totalItems,
        totalPages,
        currentPage,
        pageSize,
      };
    },
    exportCSV: () => {
      const activeCols = columns.filter((c) => visibleColumns.has(c.key));
      const headers = activeCols.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(",");
      const rows = data.map((row) =>
        activeCols
          .map((c) => {
            let val = String(c.accessor ? c.accessor(row) : row[c.key] ?? "");
            // CWE-1236 Formula Injection Sanitization
            if (/^[=+\-@\t\r]/.test(val)) {
              val = `'${val}`;
            }
            return `"${val.replace(/"/g, '""')}"`;
          })
          .join(",")
      );
      return [headers, ...rows].join("\r\n");
    },
  };
}

// Feature 12: Advanced Data Filtering
export function createFilterEngine(initialFilters = {}) {
  let activeFilters = deepClone(initialFilters);

  return {
    getFilters: () => deepClone(activeFilters),
    setFilter: (key, value) => {
      if (value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) {
        delete activeFilters[key];
      } else {
        activeFilters[key] = value;
      }
    },
    removeFilter: (key) => {
      delete activeFilters[key];
    },
    clearAll: () => {
      activeFilters = {};
    },
    getFilterChips: () => {
      const chips = [];
      for (const [key, val] of Object.entries(activeFilters)) {
        if (Array.isArray(val)) {
          val.forEach((item) => chips.push({ key, label: `${key}: ${item}`, value: item }));
        } else if (typeof val === "object" && val !== null) {
          if (val.min !== undefined || val.max !== undefined) {
            chips.push({ key, label: `${key}: ${val.min ?? 0} - ${val.max ?? "∞"}`, value: val });
          }
        } else {
          chips.push({ key, label: `${key}: ${val}`, value: val });
        }
      }
      return chips;
    },
    serializeToQueryString: () => {
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(activeFilters)) {
        if (Array.isArray(v)) {
          params.set(k, v.join(","));
        } else if (typeof v === "object" && v !== null) {
          if (v.min !== undefined) params.set(`${k}_min`, String(v.min));
          if (v.max !== undefined) params.set(`${k}_max`, String(v.max));
        } else {
          params.set(k, String(v));
        }
      }
      return params.toString();
    },
    deserializeFromQueryString: (qs) => {
      const params = new URLSearchParams(qs);
      const parsed = {};
      for (const [key, value] of params.entries()) {
        if (key.endsWith("_min") || key.endsWith("_max")) {
          const baseKey = key.replace(/_(min|max)$/, "");
          const subKey = key.endsWith("_min") ? "min" : "max";
          parsed[baseKey] = parsed[baseKey] || {};
          parsed[baseKey][subKey] = Number(value);
        } else if (value.includes(",")) {
          parsed[key] = value.split(",");
        } else {
          parsed[key] = value;
        }
      }
      activeFilters = parsed;
      return parsed;
    },
  };
}

// Feature 13: Global Keyboard Shortcuts
export function createShortcutRegistry() {
  const shortcuts = new Map();

  return {
    register: ({ key, ctrl = false, meta = false, shift = false, alt = false, allowInInputs = false, action, description }) => {
      const id = `${meta ? "Cmd+" : ""}${ctrl ? "Ctrl+" : ""}${alt ? "Alt+" : ""}${shift ? "Shift+" : ""}${key.toUpperCase()}`;
      shortcuts.set(id, { key: key.toUpperCase(), ctrl, meta, shift, alt, allowInInputs, action, description });
      return () => shortcuts.delete(id);
    },
    dispatch: (event) => {
      const isInput = event.targetTagName && ["INPUT", "TEXTAREA", "SELECT"].includes(event.targetTagName.toUpperCase());
      const eventKey = event.key.toUpperCase();
      const meta = !!event.metaKey;
      const ctrl = !!event.ctrlKey;
      const alt = !!event.altKey;
      const shift = !!event.shiftKey;

      const id = `${meta ? "Cmd+" : ""}${ctrl ? "Ctrl+" : ""}${alt ? "Alt+" : ""}${shift ? "Shift+" : ""}${eventKey}`;
      const shortcut = shortcuts.get(id);
      if (!shortcut) return false;

      if (isInput && !shortcut.allowInInputs) {
        return false; // Suppressed inside inputs
      }

      shortcut.action();
      return true;
    },
    getAllShortcuts: () => Array.from(shortcuts.values()).map((s) => ({ description: s.description })),
  };
}

// Feature 14: Subscription/Tier-Based UI Indicators
export function createTierQuotaEngine(currentTier = "Free", usage = {}) {
  const tierConfigs = {
    Free: { maxProducts: 20, maxOrders: 50, badgeColor: "bg-gray-100 text-gray-700" },
    Pro: { maxProducts: 200, maxOrders: 1000, badgeColor: "bg-blue-100 text-blue-700" },
    Business: { maxProducts: 1000, maxOrders: 10000, badgeColor: "bg-purple-100 text-purple-700" },
    Enterprise: { maxProducts: Infinity, maxOrders: Infinity, badgeColor: "bg-emerald-100 text-emerald-700" },
  };

  const config = tierConfigs[currentTier] || tierConfigs.Free;
  const productsUsed = usage.products || 0;
  const productQuotaPercent = config.maxProducts === Infinity ? 0 : Math.min(100, Math.round((productsUsed / config.maxProducts) * 100));

  let quotaState = "normal";
  if (productQuotaPercent >= 100) quotaState = "exceeded";
  else if (productQuotaPercent >= 80) quotaState = "warning";

  return {
    getTier: () => currentTier,
    getBadge: () => ({ label: currentTier, className: config.badgeColor }),
    getProductQuota: () => ({
      used: productsUsed,
      limit: config.maxProducts,
      percent: productQuotaPercent,
      state: quotaState,
    }),
    canAddProduct: () => productsUsed < config.maxProducts,
    getUpgradeTrigger: () => quotaState !== "normal",
  };
}

// Feature 15: Onboarding Data Capture Flow
export function createOnboardingWizardEngine(steps = []) {
  let currentStepIndex = 0;
  let draftData = {};
  let isComplete = false;

  return {
    getCurrentStep: () => steps[currentStepIndex],
    getCurrentStepIndex: () => currentStepIndex,
    getProgressPercent: () => Math.round(((currentStepIndex + 1) / steps.length) * 100),
    updateDraft: (data) => { draftData = deepClone({ ...draftData, ...data }); },
    getDraft: () => deepClone(draftData),
    nextStep: () => {
      if (currentStepIndex < steps.length - 1) {
        currentStepIndex++;
        return true;
      }
      isComplete = true;
      return false;
    },
    prevStep: () => {
      if (currentStepIndex > 0) {
        currentStepIndex--;
        return true;
      }
      return false;
    },
    skipCurrentStep: () => {
      const step = steps[currentStepIndex];
      if (step && !step.mandatory) {
        return currentStepIndex < steps.length - 1 ? (++currentStepIndex, true) : false;
      }
      return false;
    },
    isCompleted: () => isComplete,
  };
}

// Feature 16: Referral and Affiliate Pages
export function createReferralAffiliateEngine(user) {
  const cleanSuffix = (user.id || "USR").replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase() || "0001";
  const referralCode = `GK-${cleanSuffix}-${Math.floor(1000 + Math.random() * 9000)}`;
  let visits = 0;
  let conversions = 0;
  let ledger = [];

  return {
    getReferralCode: () => referralCode,
    getShareUrl: (baseUrl = "https://gorkhakart.com") => `${baseUrl}/signup?ref=${referralCode}`,
    recordVisit: () => { visits++; },
    recordConversion: ({ referredUser, orderNpr, commissionRate = 0.05 }) => {
      conversions++;
      const commissionNpr = Math.round(orderNpr * commissionRate);
      const entry = {
        id: `ref_tx_${Date.now()}_${conversions}`,
        date: new Date().toISOString(),
        referredUser,
        orderNpr,
        commissionNpr,
        status: "Pending",
      };
      ledger.unshift(entry);
      return entry;
    },
    getStats: () => {
      const conversionRate = visits === 0 ? 0 : Number(((conversions / visits) * 100).toFixed(1));
      const totalEarningsNpr = ledger.reduce((sum, item) => sum + item.commissionNpr, 0);
      return {
        visits,
        conversions,
        conversionRate,
        totalEarningsNpr,
      };
    },
    getLedger: () => [...ledger],
    markPayoutPaid: (txId) => {
      const entry = ledger.find((e) => e.id === txId);
      if (entry) entry.status = "Paid";
    },
  };
}

// Feature 17: Custom 404 / Error Pages
export function createErrorPageModel() {
  return {
    notFoundDescriptor: {
      title: "404 - Page Not Found",
      actions: ["goBack", "goHome", "searchCatalog"],
      hasSearchInput: true,
      hasNepalStorefrontNav: true,
    },
    appErrorDescriptor: {
      title: "Something Went Wrong",
      hasTryAgain: true,
      hasReturnHome: true,
      exposesDigest: true,
    },
    globalErrorDescriptor: {
      title: "Critical System Error",
      rendersHtmlRoot: true,
      hasReload: true,
    },
  };
}

// Feature 18: Mobile-Optimized SaaS Layouts
export function createMobileLayoutModel(viewportWidth = 1024) {
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;
  const isDesktop = viewportWidth >= 1024;

  return {
    viewportWidth,
    isMobile,
    isTablet,
    isDesktop,
    getTableLayoutMode: () => (isMobile ? "card-stack" : "tabular"),
    isTouchTargetCompliant: (dimensionPx) => dimensionPx >= 44,
    getDialogMode: () => (isMobile ? "bottom-sheet" : "centered-modal"),
    getSidebarMode: () => (isDesktop ? "persistent" : "off-canvas-drawer"),
  };
}

// Feature 19: Destructive Action Protection
export function createDestructiveProtectionEngine(options = {}) {
  const { title, consequenceText, requiredConfirmationPhrase = null } = options;
  let isOpen = false;
  let inputPhrase = "";
  let isExecuting = false;

  return {
    open: () => { isOpen = true; inputPhrase = ""; isExecuting = false; },
    close: () => { if (!isExecuting) { isOpen = false; inputPhrase = ""; } },
    isOpen: () => isOpen,
    setInputPhrase: (p) => { inputPhrase = p; },
    isConfirmEnabled: () => {
      if (isExecuting) return false;
      if (!requiredConfirmationPhrase) return true;
      return inputPhrase === requiredConfirmationPhrase;
    },
    getConsequenceText: () => consequenceText,
    isExecuting: () => isExecuting,
    execute: async (actionFn) => {
      if (requiredConfirmationPhrase && inputPhrase !== requiredConfirmationPhrase) {
        throw new Error("Confirmation phrase mismatch");
      }
      isExecuting = true;
      try {
        const res = await actionFn();
        isOpen = false;
        isExecuting = false;
        return res;
      } catch (err) {
        isExecuting = false;
        throw err;
      }
    },
  };
}

// Feature 20: Graceful Error Recovery
export function createAsyncRetryEngine(asyncFn, options = {}) {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 100;
  const maxDelayMs = options.maxDelayMs ?? 2000;

  let attemptCount = 0;
  let isRetrying = false;
  let lastError = null;

  const calculateDelay = (attempt) => {
    // Exponential backoff with Full Jitter
    const exponential = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt));
    return Math.floor(Math.random() * exponential);
  };

  return {
    getAttempts: () => attemptCount,
    isRetrying: () => isRetrying,
    getLastError: () => lastError,
    calculateDelay,
    execute: async () => {
      attemptCount = 0;
      isRetrying = true;
      lastError = null;

      while (attemptCount <= maxRetries) {
        try {
          const result = await asyncFn(attemptCount);
          isRetrying = false;
          return result;
        } catch (err) {
          lastError = err;
          attemptCount++;
          if (attemptCount > maxRetries) {
            isRetrying = false;
            throw err;
          }
          const delay = calculateDelay(attemptCount);
          await new Promise((r) => setTimeout(r, Math.min(delay, 20))); // simulated tick
        }
      }
    },
  };
}
