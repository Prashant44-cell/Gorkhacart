import fs from "fs";
import path from "path";
import {
  Product,
  ProductVariant,
  SellerShop,
  calculateNepalTax,
  classifyItem,
} from "@gorkhakart/shared";
import { resolveDataDir } from "./data-dir";
import { sanitizeText } from "./sanitize";
import { assertLocalFallbackAllowed } from "./product-system/storage";
import { recordAdminAuditLog } from "./product-system/audit";
import {
  generateProductSlug,
  normalizeAndValidateImages,
  normalizeSku,
  validateBoxContents,
  validateSpecifications,
  validateVariantInput,
  validateWarrantyPayload,
} from "./product-system/validation";
import { getVariantInventoryRecords } from "./product-system/warehouses";

const getDataDir = () => resolveDataDir();
const getProductsFile = () => path.join(getDataDir(), "products.json");
const getSellersFile = () => path.join(getDataDir(), "sellers.json");
const getOrdersFile = () => path.join(getDataDir(), "orders.json");

export class CatalogValidationError extends Error {
  statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = "CatalogValidationError";
  }
}

function ensureDataDir() {
  const dir = getDataDir();
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch {
      // fallback
    }
  }
}

export const DEFAULT_SELLERS: SellerShop[] = [];

export function isProductPubliclyActive(product: Product): boolean {
  if (!product) return false;
  if (product.deletedAt) return false;
  if (product.isActive === false) return false;
  if (
    product.status === "DRAFT" ||
    product.status === "INACTIVE" ||
    product.status === "ARCHIVED"
  ) {
    return false;
  }
  return true;
}

class WebCatalogStore {
  private products: Product[] = [];
  private sellers: SellerShop[] = [];

  constructor() {
    this.init();
  }

  private init() {
    ensureDataDir();
    try {
      const sellersFile = getSellersFile();
      if (fs.existsSync(sellersFile)) {
        this.sellers = JSON.parse(fs.readFileSync(sellersFile, "utf-8"));
      } else {
        this.sellers = [];
        this.saveSellers();
      }
    } catch {
      this.sellers = [];
    }

    try {
      const productsFile = getProductsFile();
      if (fs.existsSync(productsFile)) {
        this.products = JSON.parse(fs.readFileSync(productsFile, "utf-8"));
      } else {
        this.products = [];
        this.saveProducts();
      }
    } catch {
      this.products = [];
    }
  }

  private reloadFromDisk() {
    assertLocalFallbackAllowed();
    try {
      const productsFile = getProductsFile();
      if (fs.existsSync(productsFile)) {
        const raw = fs.readFileSync(productsFile, "utf-8");
        if (raw.trim()) {
          this.products = JSON.parse(raw);
        } else {
          this.products = [];
        }
      } else {
        this.products = [];
      }
    } catch (err) {
      if ((err as { statusCode?: number })?.statusCode === 503) {
        throw err;
      }
      // retain memory fallback for transient read errors
    }
  }

  private reloadSellersFromDisk() {
    assertLocalFallbackAllowed();
    try {
      const sellersFile = getSellersFile();
      if (fs.existsSync(sellersFile)) {
        const raw = fs.readFileSync(sellersFile, "utf-8");
        if (raw.trim()) {
          this.sellers = JSON.parse(raw);
        }
      }
    } catch (err) {
      if ((err as { statusCode?: number })?.statusCode === 503) {
        throw err;
      }
    }
  }

  private isProductOrSkuReferencedInOrders(idsAndSkus: string[]): boolean {
    try {
      const ordersFile = getOrdersFile();
      if (!fs.existsSync(ordersFile)) return false;
      const raw = fs.readFileSync(ordersFile, "utf-8");
      if (!raw.trim()) return false;
      const orders = JSON.parse(raw);
      if (!Array.isArray(orders)) return false;

      const targets = new Set(
        idsAndSkus.map((v) => String(v || "").trim().toLowerCase()).filter(Boolean)
      );
      if (targets.size === 0) return false;

      return orders.some((order) => {
        if (!Array.isArray(order?.items)) return false;
        return order.items.some((item: Record<string, unknown>) => {
          const itemId = String(item?.id || item?.productId || "").trim().toLowerCase();
          const itemVariantId = String(item?.variantId || "").trim().toLowerCase();
          const itemSku = String(item?.sku || "").trim().toLowerCase();
          return targets.has(itemId) || targets.has(itemVariantId) || targets.has(itemSku);
        });
      });
    } catch {
      return false;
    }
  }

  private saveProducts() {
    assertLocalFallbackAllowed();
    ensureDataDir();
    const productsFile = getProductsFile();
    const tmp = `${productsFile}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(this.products, null, 2), "utf-8");
    try {
      fs.renameSync(tmp, productsFile);
    } catch {
      fs.copyFileSync(tmp, productsFile);
      try {
        fs.unlinkSync(tmp);
      } catch {
        // ignore cleanup error
      }
    }
  }

  private saveSellers() {
    assertLocalFallbackAllowed();
    try {
      ensureDataDir();
      const sellersFile = getSellersFile();
      fs.writeFileSync(sellersFile, JSON.stringify(this.sellers, null, 2), "utf-8");
    } catch {
      // memory fallback
    }
  }

  private hydrateProduct(rawProduct: Product): Product {
    const product: Product = { ...rawProduct, sellerShop: undefined };
    const warehouseRecords = getVariantInventoryRecords();

    if (Array.isArray(product.variants) && product.variants.length > 0) {
      const hydratedVariants: ProductVariant[] = product.variants.map((variant) => {
        const matchingWh = warehouseRecords.filter(
          (r) =>
            r.variantId === variant.id ||
            (variant.sku && r.sku.toUpperCase() === variant.sku.toUpperCase())
        );
        if (matchingWh.length > 0) {
          const availableSum = matchingWh.reduce((sum, r) => sum + Math.max(0, r.availableQuantity), 0);
          return {
            ...variant,
            stock: availableSum,
            warehouseStocks: matchingWh.map((r) => ({
              warehouseId: r.warehouseId,
              availableQuantity: r.availableQuantity,
              reservedQuantity: r.reservedQuantity,
              damagedQuantity: r.damagedQuantity,
            })),
          };
        }
        return { ...variant };
      });
      product.variants = hydratedVariants;

      const activeVariants = hydratedVariants.filter((v) => v.isActive !== false && !v.deletedAt);
      if (activeVariants.length > 0) {
        product.totalStock = activeVariants.reduce((sum, v) => sum + Math.max(0, v.stock || 0), 0);
      }
    }

    if (!product.slug) {
      product.slug = generateProductSlug(product.name, product.sku);
    }
    if (!product.status) {
      product.status = product.deletedAt
        ? "ARCHIVED"
        : product.isActive === false
          ? "INACTIVE"
          : "ACTIVE";
    }
    if (product.deliveryEligible === undefined) {
      product.deliveryEligible = true;
    }

    return product;
  }

  private isSkuInUse(skuUpper: string, excludeProductId?: string, excludeVariantId?: string): boolean {
    for (const p of this.products) {
      if (p.deletedAt) continue;
      if (p.id !== excludeProductId && p.sku && p.sku.toUpperCase() === skuUpper) {
        return true;
      }
      if (Array.isArray(p.variants)) {
        for (const v of p.variants) {
          if (v.deletedAt) continue;
          if (v.id !== excludeVariantId && v.sku && v.sku.toUpperCase() === skuUpper) {
            return true;
          }
        }
      }
    }
    return false;
  }

  public getSellers(): SellerShop[] {
    this.reloadSellersFromDisk();
    return this.sellers;
  }

  public getSellerById(id: string): SellerShop | undefined {
    this.reloadSellersFromDisk();
    return this.sellers.find((s) => s.id === id);
  }

  public addSeller(sellerData: Partial<SellerShop>): SellerShop {
    this.reloadSellersFromDisk();
    const id = `shop-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const newSeller: SellerShop = {
      id,
      name: sanitizeText(sellerData.name) || "Nepali Seller Shop",
      ownerName: sanitizeText(sellerData.ownerName) || "Shop Owner",
      email: sanitizeText(sellerData.email) || "seller@gorkhakart.com",
      phone: sanitizeText(sellerData.phone) || "9800000000",
      city: sanitizeText(sellerData.city) || "Kathmandu",
      panNumber: sanitizeText(sellerData.panNumber) || "999999999",
      category: sanitizeText(sellerData.category) || "Gifts & Souvenirs",
      rating: 5.0,
      verified: true,
    };
    this.sellers.push(newSeller);
    this.saveSellers();
    return newSeller;
  }

  public getProducts(filter?: {
    category?: string;
    sellerId?: string;
    query?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: string;
    includeInactive?: boolean;
  }): Product[] {
    this.reloadFromDisk();

    let list = this.products.map((p) => this.hydrateProduct(p));

    if (!filter?.includeInactive) {
      list = list.filter((p) => isProductPubliclyActive(p));
    } else {
      list = list.filter((p) => !p.deletedAt);
    }

    if (filter?.sellerId) {
      list = list.filter((p) => p.sellerId === filter.sellerId);
    }

    if (filter?.category) {
      const catLower = filter.category.toLowerCase();
      list = list.filter((p) => p.category.toLowerCase().includes(catLower));
    }

    if (filter?.query) {
      const q = filter.query.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.slug && p.slug.toLowerCase().includes(q)) ||
          (p.shortDescription && p.shortDescription.toLowerCase().includes(q)) ||
          (p.description && p.description.toLowerCase().includes(q)) ||
          (p.variants && p.variants.some((v) => v.sku.toLowerCase().includes(q) || v.name.toLowerCase().includes(q)))
      );
    }

    if (filter?.minPrice !== undefined) {
      list = list.filter((p) => p.basePrice >= filter.minPrice!);
    }

    if (filter?.maxPrice !== undefined) {
      list = list.filter((p) => p.basePrice <= filter.maxPrice!);
    }

    if (filter?.sort === "price-asc") {
      list.sort((a, b) => a.basePrice - b.basePrice);
    } else if (filter?.sort === "price-desc") {
      list.sort((a, b) => b.basePrice - a.basePrice);
    } else {
      list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    }

    return list;
  }

  public getActiveCategories(): Array<{
    name: string;
    slug: string;
    count: number;
    subcategories: string[];
  }> {
    this.reloadFromDisk();

    const activeProducts = this.products.filter((p) => isProductPubliclyActive(p));
    const catMap = new Map<
      string,
      { name: string; slug: string; count: number; subcategories: Set<string> }
    >();

    for (const p of activeProducts) {
      if (!p.category) continue;
      const catName = p.category.trim();
      const slug = catName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      if (!catMap.has(catName)) {
        catMap.set(catName, {
          name: catName,
          slug,
          count: 0,
          subcategories: new Set<string>(),
        });
      }
      const entry = catMap.get(catName)!;
      entry.count += 1;
      if (p.subcategory && typeof p.subcategory === "string" && p.subcategory.trim()) {
        entry.subcategories.add(p.subcategory.trim());
      }
    }

    return Array.from(catMap.values()).map((c) => ({
      name: c.name,
      slug: c.slug,
      count: c.count,
      subcategories: Array.from(c.subcategories),
    }));
  }

  public getProductByIdOrSku(idOrSku: string, includeInactive = false): Product | undefined {
    this.reloadFromDisk();

    if (!idOrSku || typeof idOrSku !== "string") {
      return undefined;
    }

    const term = idOrSku.trim().toLowerCase();
    if (!term) return undefined;

    const product = this.products.find((p) => {
      const allowed = includeInactive ? !p.deletedAt : isProductPubliclyActive(p);
      if (!allowed) return false;

      if (p.id && p.id.toLowerCase() === term) return true;
      if (p.sku && p.sku.toLowerCase() === term) return true;
      if (p.slug && p.slug.toLowerCase() === term) return true;
      if (
        Array.isArray(p.variants) &&
        p.variants.some(
          (v) =>
            !v.deletedAt &&
            (includeInactive || v.isActive !== false) &&
            (v.id.toLowerCase() === term || v.sku.toLowerCase() === term)
        )
      ) {
        return true;
      }
      return false;
    });

    if (product) {
      return this.hydrateProduct(product);
    }

    return undefined;
  }

  public resolveProductAndVariant(
    productIdOrSku: string,
    variantIdOrSku?: string | null,
    includeInactive = false
  ): {
    product?: Product;
    variant?: ProductVariant;
    variantInvalid?: boolean;
  } {
    const product = this.getProductByIdOrSku(productIdOrSku, includeInactive);
    if (!product) {
      return {};
    }

    const activeVariants = (product.variants || []).filter(
      (v) => !v.deletedAt && (includeInactive || v.isActive !== false)
    );

    if (variantIdOrSku) {
      const vTerm = String(variantIdOrSku).trim().toLowerCase();
      if (activeVariants.length === 0) {
        if (
          (product.id && product.id.toLowerCase() === vTerm) ||
          (product.sku && product.sku.toLowerCase() === vTerm)
        ) {
          return { product };
        }
        return { product, variantInvalid: true };
      }
      const matched = activeVariants.find(
        (v) => v.id.toLowerCase() === vTerm || v.sku.toLowerCase() === vTerm
      );
      if (!matched) {
        return { product, variantInvalid: true };
      }
      return { product, variant: matched };
    }

    // Check if productIdOrSku itself identified a variant
    const pTerm = productIdOrSku.trim().toLowerCase();
    const matchedByProductTerm = activeVariants.find(
      (v) => v.id.toLowerCase() === pTerm || v.sku.toLowerCase() === pTerm
    );
    if (matchedByProductTerm) {
      return { product, variant: matchedByProductTerm };
    }

    return {
      product,
      variant: activeVariants[0],
    };
  }

  public addProduct(
    input: Partial<Product> & { sellerId?: string; actorId?: string }
  ): Product {
    this.reloadFromDisk();
    this.reloadSellersFromDisk();

    const name = sanitizeText(input.name || "Untitled Item");
    if (!name || name.length < 2) {
      throw new CatalogValidationError("Product name must be at least 2 characters.");
    }

    const basePriceRaw = input.basePrice !== undefined ? Number(input.basePrice) : 100;
    if (!Number.isFinite(basePriceRaw) || basePriceRaw <= 0) {
      throw new CatalogValidationError("Product basePrice must be a positive number.");
    }
    const basePrice = Math.round(basePriceRaw * 100) / 100;

    let compareAtPrice: number | undefined = undefined;
    if (
      input.compareAtPrice !== undefined &&
      input.compareAtPrice !== null &&
      String(input.compareAtPrice) !== ""
    ) {
      const cap = Number(input.compareAtPrice);
      if (!Number.isFinite(cap) || cap <= basePrice) {
        throw new CatalogValidationError(
          "compareAtPrice must be strictly greater than selling price."
        );
      }
      compareAtPrice = Math.round(cap * 100) / 100;
    }

    const shortDescription = input.shortDescription
      ? sanitizeText(input.shortDescription).slice(0, 320)
      : undefined;
    const description = sanitizeText(input.description || "");

    let category = sanitizeText(input.category || "");
    let subcategory = input.subcategory ? sanitizeText(input.subcategory) : undefined;
    if (!category || category.toLowerCase() === "auto") {
      const classification = classifyItem(name, description, basePrice);
      category = classification.category;
      subcategory = classification.subcategory;
    }

    const taxInfo = calculateNepalTax(input.taxCategory || category, basePrice);

    let sellerShop: SellerShop | undefined = undefined;
    if (input.sellerId) {
      sellerShop = this.sellers.find((s) => s.id === input.sellerId);
    }
    if (!sellerShop && input.sellerShop) {
      sellerShop = input.sellerShop;
    }
    if (!sellerShop && this.sellers.length > 0) {
      sellerShop = this.sellers[0];
    }

    const id = `gk-item-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const categoryPrefix = category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "X") || "PRD";
    const sku = input.sku
      ? normalizeSku(input.sku)
      : `GK-${categoryPrefix}-${Date.now().toString().slice(-6)}`;

    if (!sku) {
      throw new CatalogValidationError("Valid SKU is required.");
    }
    if (this.isSkuInUse(sku.toUpperCase())) {
      throw new CatalogValidationError(`SKU '${sku}' is already in use.`);
    }

    const slug = input.slug
      ? generateProductSlug(input.slug)
      : generateProductSlug(name, sku);

    // Images validation
    const rawImageSource =
      input.productImages && input.productImages.length > 0
        ? input.productImages
        : input.images && input.images.length > 0
          ? input.images
          : ["/product-placeholder.svg"];

    const imageCheck = normalizeAndValidateImages(rawImageSource, name);
    if (!imageCheck.valid) {
      throw new CatalogValidationError(imageCheck.error || "Invalid product images.");
    }

    // Specifications validation
    const specRowsCheck = validateSpecifications(input.specifications);
    if (!specRowsCheck.valid) {
      throw new CatalogValidationError(specRowsCheck.error || "Invalid specifications.");
    }
    const mergedSpecs: Record<string, string> = {
      ...(input.specs && typeof input.specs === "object"
        ? Object.fromEntries(
          Object.entries(input.specs).map(([k, v]) => [sanitizeText(k), sanitizeText(v)])
        )
        : {}),
      ...specRowsCheck.flatSpecs,
    };
    if (Object.keys(mergedSpecs).length === 0) {
      mergedSpecs["Origin"] = input.madeInNepal !== false ? "Nepal" : "Imported";
    }

    // Box contents validation
    const rawBox =
      input.boxContents && input.boxContents.length > 0
        ? input.boxContents
        : input.packageContents || [];
    const boxCheck = validateBoxContents(rawBox);
    if (!boxCheck.valid) {
      throw new CatalogValidationError(boxCheck.error || "Invalid box contents.");
    }

    // Warranty validation
    const warrantyCheck = validateWarrantyPayload(input.warrantyDetails);
    if (!warrantyCheck.valid) {
      throw new CatalogValidationError(warrantyCheck.error || "Invalid warranty details.");
    }

    // Variants validation
    const validatedVariants: ProductVariant[] = [];
    if (Array.isArray(input.variants) && input.variants.length > 0) {
      for (const rawVar of input.variants) {
        const vCheck = validateVariantInput(rawVar, validatedVariants);
        if (!vCheck.valid || !vCheck.variant) {
          throw new CatalogValidationError(vCheck.error || "Invalid product variant.");
        }
        if (this.isSkuInUse(vCheck.variant.sku.toUpperCase())) {
          throw new CatalogValidationError(
            `Variant SKU '${vCheck.variant.sku}' is already in use.`
          );
        }
        validatedVariants.push({
          ...vCheck.variant,
          productId: id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    }

    const totalStockInput =
      input.totalStock !== undefined ? Number(input.totalStock) : 15;
    if (!Number.isFinite(totalStockInput) || totalStockInput < 0) {
      throw new CatalogValidationError("totalStock must be a non-negative integer.");
    }

    const activeVariantStockSum = validatedVariants
      .filter((v) => v.isActive !== false)
      .reduce((sum, v) => sum + v.stock, 0);
    const totalStock =
      validatedVariants.length > 0 ? activeVariantStockSum : Math.floor(totalStockInput);

    const status = input.status || (input.isActive === false ? "INACTIVE" : "ACTIVE");
    const isActive = status === "ACTIVE" && input.isActive !== false;
    const now = new Date().toISOString();

    const newProduct: Product = {
      id,
      name,
      slug,
      sku,
      category,
      subcategory: subcategory || undefined,
      brand: sanitizeText(input.brand || sellerShop?.name || "Nepali Brand"),
      basePrice,
      compareAtPrice,
      taxCategory: input.taxCategory ? sanitizeText(input.taxCategory) : category,
      shortDescription,
      description,
      status,
      images: imageCheck.urls,
      productImages: imageCheck.images.map((img) => ({ ...img, productId: id })),
      specs: mergedSpecs,
      specifications: specRowsCheck.rows,
      isActive,
      totalStock,
      sellerId: sellerShop?.id,
      sellerName: sellerShop?.name,
      nepalTax: taxInfo,
      madeInNepal: input.madeInNepal !== undefined ? Boolean(input.madeInNepal) : true,
      weightKg:
        input.weightKg !== undefined && Number.isFinite(Number(input.weightKg))
          ? Math.max(0.05, Number(input.weightKg))
          : undefined,
      deliveryEligible: input.deliveryEligible !== undefined ? Boolean(input.deliveryEligible) : true,
      fragile: input.fragile !== undefined ? Boolean(input.fragile) : undefined,
      sensitive: input.sensitive !== undefined ? Boolean(input.sensitive) : undefined,
      requiresInsurance:
        input.requiresInsurance !== undefined ? Boolean(input.requiresInsurance) : undefined,
      hubToDoorRequired:
        input.hubToDoorRequired !== undefined ? Boolean(input.hubToDoorRequired) : undefined,
      blockedRelatedIds: Array.isArray(input.blockedRelatedIds)
        ? input.blockedRelatedIds.map((x) => sanitizeText(x)).filter(Boolean)
        : [],
      variants: validatedVariants,
      boxContents: boxCheck.items,
      packageContents: boxCheck.items.map((b) =>
        b.quantity > 1 ? `${b.itemName} x${b.quantity}` : b.itemName
      ),
      compatibility: Array.isArray(input.compatibility)
        ? input.compatibility.map((c) => sanitizeText(c)).filter(Boolean)
        : undefined,
      warranty: input.warranty
        ? sanitizeText(input.warranty)
        : warrantyCheck.warranty
          ? `${warrantyCheck.warranty.durationMonths} months (${warrantyCheck.warranty.provider})`
          : undefined,
      warrantyDetails: warrantyCheck.warranty,
      usageInstructions: input.usageInstructions
        ? sanitizeText(input.usageInstructions).slice(0, 2000)
        : undefined,
      careInstructions: input.careInstructions
        ? sanitizeText(input.careInstructions).slice(0, 2000)
        : undefined,
      returnPolicySummary: input.returnPolicySummary
        ? sanitizeText(input.returnPolicySummary).slice(0, 1000)
        : undefined,
      seoTitle: input.seoTitle ? sanitizeText(input.seoTitle).slice(0, 160) : undefined,
      seoDescription: input.seoDescription
        ? sanitizeText(input.seoDescription).slice(0, 320)
        : undefined,
      createdAt: now,
      updatedAt: now,
    };

    this.products.unshift(newProduct);
    this.saveProducts();

    if (input.actorId) {
      recordAdminAuditLog({
        actorId: input.actorId,
        action: "create_product",
        entityType: "product",
        entityId: newProduct.id,
        summary: `Created product '${newProduct.name}' (${newProduct.sku})`,
      });
    }

    return this.hydrateProduct(newProduct);
  }

  public updateProduct(
    idOrSku: string,
    patch: Partial<Product>,
    actorId: string
  ): Product | null {
    this.reloadFromDisk();
    const term = String(idOrSku || "").trim().toLowerCase();
    if (!term) return null;

    const index = this.products.findIndex(
      (p) =>
        !p.deletedAt &&
        ((p.id && p.id.toLowerCase() === term) ||
          (p.sku && p.sku.toLowerCase() === term) ||
          (p.slug && p.slug.toLowerCase() === term))
    );
    if (index === -1) return null;

    const existing = this.products[index];
    const nextName = patch.name !== undefined ? sanitizeText(patch.name) : existing.name;
    if (!nextName || nextName.length < 2) {
      throw new CatalogValidationError("Product name must be at least 2 characters.");
    }

    const nextBasePrice =
      patch.basePrice !== undefined ? Number(patch.basePrice) : existing.basePrice;
    if (!Number.isFinite(nextBasePrice) || nextBasePrice <= 0) {
      throw new CatalogValidationError("Product basePrice must be positive.");
    }

    let nextCompareAt = existing.compareAtPrice;
    if (patch.compareAtPrice !== undefined) {
      if (patch.compareAtPrice === null || String(patch.compareAtPrice) === "") {
        nextCompareAt = undefined;
      } else {
        const cap = Number(patch.compareAtPrice);
        if (!Number.isFinite(cap) || cap <= nextBasePrice) {
          throw new CatalogValidationError(
            "compareAtPrice must be strictly greater than selling price."
          );
        }
        nextCompareAt = Math.round(cap * 100) / 100;
      }
    }

    let nextSku = existing.sku;
    if (patch.sku !== undefined && normalizeSku(patch.sku) !== existing.sku) {
      nextSku = normalizeSku(patch.sku);
      if (!nextSku) throw new CatalogValidationError("Invalid SKU.");
      if (this.isSkuInUse(nextSku.toUpperCase(), existing.id)) {
        throw new CatalogValidationError(`SKU '${nextSku}' is already in use.`);
      }
    }

    let nextImages = existing.images;
    let nextProductImages = existing.productImages;
    if (patch.productImages !== undefined || patch.images !== undefined) {
      const rawImgs =
        patch.productImages !== undefined ? patch.productImages : patch.images;
      const imgCheck = normalizeAndValidateImages(rawImgs, nextName);
      if (!imgCheck.valid) {
        throw new CatalogValidationError(imgCheck.error || "Invalid images.");
      }
      nextImages = imgCheck.urls;
      nextProductImages = imgCheck.images.map((img) => ({
        ...img,
        productId: existing.id,
      }));
    }

    let nextSpecs = existing.specs;
    let nextSpecRows = existing.specifications;
    if (patch.specifications !== undefined) {
      const specCheck = validateSpecifications(patch.specifications);
      if (!specCheck.valid) {
        throw new CatalogValidationError(specCheck.error || "Invalid specifications.");
      }
      nextSpecRows = specCheck.rows;
      nextSpecs = {
        ...(patch.specs && typeof patch.specs === "object"
          ? Object.fromEntries(
            Object.entries(patch.specs).map(([k, v]) => [sanitizeText(k), sanitizeText(v)])
          )
          : {}),
        ...specCheck.flatSpecs,
      };
    } else if (patch.specs !== undefined && typeof patch.specs === "object") {
      nextSpecs = Object.fromEntries(
        Object.entries(patch.specs).map(([k, v]) => [sanitizeText(k), sanitizeText(v)])
      );
    }

    let nextBoxContents = existing.boxContents;
    let nextPackageContents = existing.packageContents;
    if (patch.boxContents !== undefined || patch.packageContents !== undefined) {
      const rawBox =
        patch.boxContents !== undefined ? patch.boxContents : patch.packageContents;
      const boxCheck = validateBoxContents(rawBox);
      if (!boxCheck.valid) {
        throw new CatalogValidationError(boxCheck.error || "Invalid box contents.");
      }
      nextBoxContents = boxCheck.items;
      nextPackageContents = boxCheck.items.map((b) =>
        b.quantity > 1 ? `${b.itemName} x${b.quantity}` : b.itemName
      );
    }

    let nextWarrantyDetails = existing.warrantyDetails;
    if (patch.warrantyDetails !== undefined) {
      const wCheck = validateWarrantyPayload(patch.warrantyDetails);
      if (!wCheck.valid) {
        throw new CatalogValidationError(wCheck.error || "Invalid warranty payload.");
      }
      nextWarrantyDetails = wCheck.warranty;
    }

    const nextCategory =
      patch.category !== undefined ? sanitizeText(patch.category) : existing.category;
    const nextStatus =
      patch.status !== undefined
        ? patch.status
        : patch.isActive !== undefined
          ? patch.isActive
            ? "ACTIVE"
            : "INACTIVE"
          : existing.status || "ACTIVE";
    const nextIsActive = nextStatus === "ACTIVE" && (patch.isActive !== undefined ? Boolean(patch.isActive) : true);

    const updated: Product = {
      ...existing,
      name: nextName,
      slug:
        patch.slug !== undefined
          ? generateProductSlug(patch.slug)
          : existing.slug || generateProductSlug(nextName, nextSku),
      sku: nextSku,
      category: nextCategory,
      subcategory:
        patch.subcategory !== undefined ? sanitizeText(patch.subcategory) : existing.subcategory,
      brand: patch.brand !== undefined ? sanitizeText(patch.brand) : existing.brand,
      basePrice: Math.round(nextBasePrice * 100) / 100,
      compareAtPrice: nextCompareAt,
      taxCategory:
        patch.taxCategory !== undefined ? sanitizeText(patch.taxCategory) : existing.taxCategory,
      nepalTax: calculateNepalTax(
        patch.taxCategory || nextCategory,
        Math.round(nextBasePrice * 100) / 100
      ),
      shortDescription:
        patch.shortDescription !== undefined
          ? sanitizeText(patch.shortDescription).slice(0, 320)
          : existing.shortDescription,
      description:
        patch.description !== undefined ? sanitizeText(patch.description) : existing.description,
      status: nextStatus,
      isActive: nextIsActive,
      images: nextImages,
      productImages: nextProductImages,
      specs: nextSpecs,
      specifications: nextSpecRows,
      boxContents: nextBoxContents,
      packageContents: nextPackageContents,
      warranty:
        patch.warranty !== undefined
          ? sanitizeText(patch.warranty)
          : nextWarrantyDetails
            ? `${nextWarrantyDetails.durationMonths} months (${nextWarrantyDetails.provider})`
            : existing.warranty,
      warrantyDetails: nextWarrantyDetails,
      usageInstructions:
        patch.usageInstructions !== undefined
          ? sanitizeText(patch.usageInstructions).slice(0, 2000)
          : existing.usageInstructions,
      careInstructions:
        patch.careInstructions !== undefined
          ? sanitizeText(patch.careInstructions).slice(0, 2000)
          : existing.careInstructions,
      returnPolicySummary:
        patch.returnPolicySummary !== undefined
          ? sanitizeText(patch.returnPolicySummary).slice(0, 1000)
          : existing.returnPolicySummary,
      madeInNepal:
        patch.madeInNepal !== undefined ? Boolean(patch.madeInNepal) : existing.madeInNepal,
      weightKg:
        patch.weightKg !== undefined ? Math.max(0.05, Number(patch.weightKg)) : existing.weightKg,
      deliveryEligible:
        patch.deliveryEligible !== undefined
          ? Boolean(patch.deliveryEligible)
          : existing.deliveryEligible,
      fragile: patch.fragile !== undefined ? Boolean(patch.fragile) : existing.fragile,
      sensitive: patch.sensitive !== undefined ? Boolean(patch.sensitive) : existing.sensitive,
      requiresInsurance:
        patch.requiresInsurance !== undefined
          ? Boolean(patch.requiresInsurance)
          : existing.requiresInsurance,
      hubToDoorRequired:
        patch.hubToDoorRequired !== undefined
          ? Boolean(patch.hubToDoorRequired)
          : existing.hubToDoorRequired,
      blockedRelatedIds:
        patch.blockedRelatedIds !== undefined && Array.isArray(patch.blockedRelatedIds)
          ? patch.blockedRelatedIds.map((x) => sanitizeText(x)).filter(Boolean)
          : existing.blockedRelatedIds,
      seoTitle:
        patch.seoTitle !== undefined
          ? sanitizeText(patch.seoTitle).slice(0, 160)
          : existing.seoTitle,
      seoDescription:
        patch.seoDescription !== undefined
          ? sanitizeText(patch.seoDescription).slice(0, 320)
          : existing.seoDescription,
      totalStock:
        patch.totalStock !== undefined && (!existing.variants || existing.variants.length === 0)
          ? Math.max(0, Math.floor(Number(patch.totalStock)))
          : existing.totalStock,
      updatedAt: new Date().toISOString(),
    };

    this.products[index] = updated;
    this.saveProducts();

    recordAdminAuditLog({
      actorId,
      action: "update_product",
      entityType: "product",
      entityId: updated.id,
      summary: `Updated product '${updated.name}' (${updated.sku}, status=${updated.status})`,
    });

    return this.hydrateProduct(updated);
  }

  public addProductVariant(
    productIdOrSku: string,
    rawVariant: unknown,
    actorId: string
  ): ProductVariant {
    this.reloadFromDisk();
    const term = String(productIdOrSku || "").trim().toLowerCase();
    const idx = this.products.findIndex(
      (p) =>
        !p.deletedAt &&
        ((p.id && p.id.toLowerCase() === term) ||
          (p.sku && p.sku.toLowerCase() === term) ||
          (p.slug && p.slug.toLowerCase() === term))
    );
    if (idx === -1) {
      throw new CatalogValidationError("Target product not found.");
    }

    const product = this.products[idx];
    const currentVariants = product.variants || [];
    const check = validateVariantInput(rawVariant, currentVariants);
    if (!check.valid || !check.variant) {
      throw new CatalogValidationError(check.error || "Invalid variant.");
    }
    if (this.isSkuInUse(check.variant.sku.toUpperCase())) {
      throw new CatalogValidationError(`SKU '${check.variant.sku}' is already in use.`);
    }

    const now = new Date().toISOString();
    const createdVariant: ProductVariant = {
      ...check.variant,
      productId: product.id,
      createdAt: now,
      updatedAt: now,
    };

    const nextVariants = [...currentVariants, createdVariant];
    product.variants = nextVariants;
    product.totalStock = nextVariants
      .filter((v) => v.isActive !== false && !v.deletedAt)
      .reduce((sum, v) => sum + Math.max(0, v.stock), 0);
    product.updatedAt = now;

    this.saveProducts();

    recordAdminAuditLog({
      actorId,
      action: "create_variant",
      entityType: "variant",
      entityId: createdVariant.id,
      summary: `Added variant '${createdVariant.name}' (${createdVariant.sku}) to ${product.id}`,
    });

    return createdVariant;
  }

  public updateProductVariant(
    variantIdOrSku: string,
    rawPatch: Record<string, unknown>,
    actorId: string
  ): ProductVariant | null {
    this.reloadFromDisk();
    const term = String(variantIdOrSku || "").trim().toLowerCase();

    for (const product of this.products) {
      if (product.deletedAt || !Array.isArray(product.variants)) continue;
      const vIdx = product.variants.findIndex(
        (v) => !v.deletedAt && (v.id.toLowerCase() === term || v.sku.toLowerCase() === term)
      );
      if (vIdx === -1) continue;

      const existing = product.variants[vIdx];
      const merged = { ...existing, ...rawPatch, id: existing.id };
      const check = validateVariantInput(merged, product.variants, existing.id);
      if (!check.valid || !check.variant) {
        throw new CatalogValidationError(check.error || "Invalid variant update.");
      }
      if (this.isSkuInUse(check.variant.sku.toUpperCase(), undefined, existing.id)) {
        throw new CatalogValidationError(`SKU '${check.variant.sku}' is already in use.`);
      }

      const now = new Date().toISOString();
      const updatedVariant: ProductVariant = {
        ...existing,
        ...check.variant,
        productId: product.id,
        createdAt: existing.createdAt,
        updatedAt: now,
      };
      product.variants[vIdx] = updatedVariant;
      product.totalStock = product.variants
        .filter((v) => v.isActive !== false && !v.deletedAt)
        .reduce((sum, v) => sum + Math.max(0, v.stock), 0);
      product.updatedAt = now;

      this.saveProducts();

      recordAdminAuditLog({
        actorId,
        action: "update_variant",
        entityType: "variant",
        entityId: updatedVariant.id,
        summary: `Updated variant ${updatedVariant.sku} (price=${updatedVariant.price}, stock=${updatedVariant.stock})`,
      });

      return updatedVariant;
    }

    return null;
  }

  public deleteProductVariant(
    variantIdOrSku: string,
    actorId: string
  ): { deleted: boolean; archived?: boolean; error?: string } {
    this.reloadFromDisk();
    const term = String(variantIdOrSku || "").trim().toLowerCase();

    for (const product of this.products) {
      if (product.deletedAt || !Array.isArray(product.variants)) continue;
      const vIdx = product.variants.findIndex(
        (v) => !v.deletedAt && (v.id.toLowerCase() === term || v.sku.toLowerCase() === term)
      );
      if (vIdx === -1) continue;

      const variant = product.variants[vIdx];
      const referenced = this.isProductOrSkuReferencedInOrders([variant.id, variant.sku]);
      const now = new Date().toISOString();

      if (referenced) {
        product.variants[vIdx] = {
          ...variant,
          isActive: false,
          deletedAt: now,
          updatedAt: now,
        };
      } else {
        product.variants.splice(vIdx, 1);
      }

      product.totalStock = product.variants
        .filter((v) => v.isActive !== false && !v.deletedAt)
        .reduce((sum, v) => sum + Math.max(0, v.stock), 0);
      product.updatedAt = now;
      this.saveProducts();

      recordAdminAuditLog({
        actorId,
        action: referenced ? "archive_variant" : "delete_variant",
        entityType: "variant",
        entityId: variant.id,
        summary: `${referenced ? "Archived" : "Deleted"} variant ${variant.sku}`,
      });

      return { deleted: true, archived: referenced };
    }

    return { deleted: false, error: "Variant not found." };
  }

  public deleteProduct(idOrSku: string, actorId?: string): boolean {
    this.reloadFromDisk();

    if (!idOrSku || typeof idOrSku !== "string") {
      return false;
    }

    const term = idOrSku.trim().toLowerCase();
    if (!term) return false;

    const index = this.products.findIndex(
      (p) =>
        (p.id && p.id.toLowerCase() === term) ||
        (p.sku && p.sku.toLowerCase() === term) ||
        (p.slug && p.slug.toLowerCase() === term)
    );

    if (index === -1) {
      return false;
    }

    const product = this.products[index];
    const refs = [
      product.id,
      product.sku,
      ...(product.variants || []).flatMap((v) => [v.id, v.sku]),
    ];
    const isReferenced = this.isProductOrSkuReferencedInOrders(refs);

    if (isReferenced) {
      product.isActive = false;
      product.status = "ARCHIVED";
      (product as Product & { archivedAt?: string }).archivedAt = new Date().toISOString();
    } else {
      this.products.splice(index, 1);
    }

    this.saveProducts();

    if (actorId) {
      recordAdminAuditLog({
        actorId,
        action: isReferenced ? "archive_product" : "delete_product",
        entityType: "product",
        entityId: product.id,
        summary: `${isReferenced ? "Archived" : "Deleted"} product '${product.name}' (${product.sku})`,
      });
    }

    return true;
  }

  public deductStock(
    productIdOrSku: string,
    quantity: number,
    variantIdOrSku?: string | null
  ): boolean {
    if (!productIdOrSku || !Number.isSafeInteger(quantity) || quantity <= 0) {
      return false;
    }

    this.reloadFromDisk();

    const term = productIdOrSku.trim().toLowerCase();
    const product = this.products.find((p) => {
      if (!isProductPubliclyActive(p)) return false;
      if ((p.id && p.id.toLowerCase() === term) || (p.sku && p.sku.toLowerCase() === term)) {
        return true;
      }
      return Boolean(
        p.variants?.some(
          (v) =>
            v.isActive !== false &&
            !v.deletedAt &&
            (v.id.toLowerCase() === term || v.sku.toLowerCase() === term)
        )
      );
    });

    if (!product) {
      return false;
    }

    const vTarget = (variantIdOrSku || "").trim().toLowerCase();
    const activeVariants = (product.variants || []).filter(
      (v) => v.isActive !== false && !v.deletedAt
    );

    if (activeVariants.length > 0) {
      const targetVariant = vTarget
        ? activeVariants.find(
          (v) => v.id.toLowerCase() === vTarget || v.sku.toLowerCase() === vTarget
        )
        : activeVariants.find(
          (v) => v.id.toLowerCase() === term || v.sku.toLowerCase() === term
        ) || activeVariants[0];

      if (!targetVariant || targetVariant.stock < quantity) {
        return false;
      }

      targetVariant.stock -= quantity;
      product.totalStock = activeVariants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
      product.updatedAt = new Date().toISOString();
      this.saveProducts();
      return true;
    }

    if ((product.totalStock ?? 0) < quantity) {
      return false;
    }

    product.totalStock = (product.totalStock ?? 0) - quantity;
    product.updatedAt = new Date().toISOString();
    this.saveProducts();
    return true;
  }

  public restoreStock(
    productIdOrSku: string,
    quantity: number,
    variantIdOrSku?: string | null
  ): boolean {
    if (!productIdOrSku || !Number.isSafeInteger(quantity) || quantity <= 0) {
      return false;
    }

    this.reloadFromDisk();

    const term = productIdOrSku.trim().toLowerCase();
    const product = this.products.find((p) => {
      if ((p.id && p.id.toLowerCase() === term) || (p.sku && p.sku.toLowerCase() === term)) {
        return true;
      }
      return Boolean(
        p.variants?.some((v) => v.id.toLowerCase() === term || v.sku.toLowerCase() === term)
      );
    });

    if (!product) {
      return false;
    }

    const vTarget = (variantIdOrSku || "").trim().toLowerCase();
    const activeVariants = (product.variants || []).filter(
      (v) => v.isActive !== false && !v.deletedAt
    );

    if (activeVariants.length > 0) {
      const targetVariant = vTarget
        ? activeVariants.find(
          (v) => v.id.toLowerCase() === vTarget || v.sku.toLowerCase() === vTarget
        )
        : activeVariants.find(
          (v) => v.id.toLowerCase() === term || v.sku.toLowerCase() === term
        ) || activeVariants[0];

      if (targetVariant) {
        targetVariant.stock += quantity;
        product.totalStock = activeVariants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
        product.updatedAt = new Date().toISOString();
        this.saveProducts();
        return true;
      }
    }

    product.totalStock = (product.totalStock ?? 0) + quantity;
    product.updatedAt = new Date().toISOString();
    this.saveProducts();
    return true;
  }

  public clearAllProducts(): void {
    this.products = [];
    this.saveProducts();
  }
}

export const webCatalogStore = new WebCatalogStore();
