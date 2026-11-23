import fs from "fs";
import path from "path";
import { Product, SellerShop, calculateNepalTax, classifyItem } from "@gorkhakart/shared";
import { resolveDataDir } from "./data-dir";

const getDataDir = () => resolveDataDir();
const getProductsFile = () => path.join(getDataDir(), "products.json");
const getSellersFile = () => path.join(getDataDir(), "sellers.json");
const getOrdersFile = () => path.join(getDataDir(), "orders.json");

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
    } catch (e) {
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
    } catch (e) {
      this.products = [];
    }
  }

  private reloadFromDisk() {
    try {
      const productsFile = getProductsFile();
      if (fs.existsSync(productsFile)) {
        const raw = fs.readFileSync(productsFile, "utf-8");
        if (raw.trim()) {
          this.products = JSON.parse(raw);
        }
      }
    } catch (e) {
      // retain in-memory fallback
    }
  }

  private isProductReferencedInOrders(id: string, sku: string): boolean {
    try {
      const ordersFile = getOrdersFile();
      if (!fs.existsSync(ordersFile)) return false;
      const raw = fs.readFileSync(ordersFile, "utf-8");
      if (!raw.trim()) return false;
      const orders = JSON.parse(raw);
      if (!Array.isArray(orders)) return false;

      const idLower = (id || "").trim().toLowerCase();
      const skuLower = (sku || "").trim().toLowerCase();

      return orders.some((order) => {
        if (!Array.isArray(order?.items)) return false;
        return order.items.some((item: any) => {
          const itemId = String(item?.id || item?.productId || "").trim().toLowerCase();
          const itemSku = String(item?.sku || "").trim().toLowerCase();
          return (
            (idLower && itemId === idLower) ||
            (skuLower && (itemId === skuLower || itemSku === skuLower)) ||
            (idLower && itemSku === idLower)
          );
        });
      });
    } catch {
      return false;
    }
  }

  private saveProducts() {
    try {
      ensureDataDir();
      const productsFile = getProductsFile();
      const tmp = productsFile + ".tmp";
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
    } catch (e) {
      // memory fallback
    }
  }

  private saveSellers() {
    try {
      ensureDataDir();
      const sellersFile = getSellersFile();
      fs.writeFileSync(sellersFile, JSON.stringify(this.sellers, null, 2), "utf-8");
    } catch (e) {
      // memory fallback
    }
  }

  public getSellers(): SellerShop[] {
    return this.sellers;
  }

  public getSellerById(id: string): SellerShop | undefined {
    return this.sellers.find((s) => s.id === id);
  }

  public addSeller(sellerData: Partial<SellerShop>): SellerShop {
    const id = `shop-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const newSeller: SellerShop = {
      id,
      name: sellerData.name || "Nepali Seller Shop",
      ownerName: sellerData.ownerName || "Shop Owner",
      email: sellerData.email || "seller@gorkhakart.com",
      phone: sellerData.phone || "9800000000",
      city: sellerData.city || "Kathmandu",
      panNumber: sellerData.panNumber || "999999999",
      category: sellerData.category || "Gifts & Souvenirs",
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

    let list = [...this.products];

    // By default, public storefront, search, and catalog queries only include active products
    if (!filter?.includeInactive) {
      list = list.filter((p) => p.isActive !== false);
    }

    if (filter?.sellerId) {
      list = list.filter((p) => p.sellerId === filter.sellerId || p.sellerShop?.id === filter.sellerId);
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
          (p.description && p.description.toLowerCase().includes(q))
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

    return list.map(product => ({ ...product, sellerShop: undefined }));
  }

  public getActiveCategories(): Array<{ name: string; slug: string; count: number; subcategories: string[] }> {
    this.reloadFromDisk();

    // Only count active products
    const activeProducts = this.products.filter((p) => p.isActive !== false);

    const catMap = new Map<string, { name: string; slug: string; count: number; subcategories: Set<string> }>();

    for (const p of activeProducts) {
      if (!p.category) continue;
      const catName = p.category.trim();
      const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      if (!catMap.has(catName)) {
        catMap.set(catName, {
          name: catName,
          slug,
          count: 0,
          subcategories: new Set<string>()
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
      subcategories: Array.from(c.subcategories)
    }));
  }

  public getProductByIdOrSku(idOrSku: string, includeInactive = false): Product | undefined {
    this.reloadFromDisk();

    if (!idOrSku || typeof idOrSku !== "string") {
      return undefined;
    }

    const term = idOrSku.trim().toLowerCase();
    const product = this.products.find(
      (p) =>
        ((p.id && p.id.toLowerCase() === term) || (p.sku && p.sku.toLowerCase() === term)) &&
        (includeInactive || p.isActive !== false)
    );
    if (product) {
      return { ...product, sellerShop: undefined };
    }

    return undefined;
  }

  public addProduct(input: Partial<Product> & { sellerId?: string }): Product {
    this.reloadFromDisk();

    const basePrice = Math.max(1, Number(input.basePrice) || 100);
    const name = (input.name || "Untitled Item").trim();
    const description = (input.description || "").trim();

    // 1. Auto-categorize if needed
    let category = input.category;
    let subcategory = input.subcategory;
    if (!category || category === "auto") {
      const classification = classifyItem(name, description, basePrice);
      category = classification.category;
      subcategory = classification.subcategory;
    }

    // 2. Nepal Tax System Calculation
    const taxInfo = calculateNepalTax(category, basePrice);

    // 3. Resolve Seller Shop
    let sellerShop: SellerShop | undefined = undefined;
    if (input.sellerId) {
      sellerShop = this.getSellerById(input.sellerId);
    }
    if (!sellerShop && input.sellerShop) {
      sellerShop = input.sellerShop;
    }
    if (!sellerShop && this.sellers.length > 0) {
      sellerShop = this.sellers[0];
    }

    // 4. Generate unique ID & SKU
    const id = `gk-item-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const categoryPrefix = category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
    const sku = input.sku || `GK-${categoryPrefix}-${Date.now().toString().slice(-6)}`;

    const newProduct: Product = {
      id,
      name,
      sku,
      category,
      subcategory: subcategory || undefined,
      brand: input.brand || sellerShop?.name || "Nepali Brand",
      basePrice,
      description,
      images: input.images && input.images.length > 0 ? input.images : [
        "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=600"
      ],
      specs: input.specs || {
        "Origin": "Nepal 🇳🇵",
        "Listed By": sellerShop?.name || "Verified Nepali Seller",
        "PAN/VAT Status": sellerShop?.panNumber ? `Registered (PAN ${sellerShop.panNumber})` : "Registered"
      },
      isActive: true,
      totalStock: Number(input.totalStock) || 15,
      sellerShop,
      sellerId: sellerShop?.id,
      sellerName: sellerShop?.name,
      nepalTax: taxInfo,
      madeInNepal: input.madeInNepal !== undefined ? input.madeInNepal : true,
      createdAt: new Date().toISOString(),
    };

    this.products.unshift(newProduct);
    this.saveProducts();
    return newProduct;
  }

  public deleteProduct(idOrSku: string): boolean {
    this.reloadFromDisk();

    if (!idOrSku || typeof idOrSku !== "string") {
      return false;
    }

    const term = idOrSku.trim().toLowerCase();
    if (!term) return false;

    const index = this.products.findIndex(
      (p) => (p.id && p.id.toLowerCase() === term) || (p.sku && p.sku.toLowerCase() === term)
    );

    if (index === -1) {
      return false;
    }

    const product = this.products[index];
    const isReferenced = this.isProductReferencedInOrders(product.id, product.sku);

    if (isReferenced) {
      // If the product is referenced by historical orders, do NOT delete it permanently.
      // Instead, safely mark it inactive/archived to preserve historical records, invoices, and references.
      product.isActive = false;
      (product as any).archivedAt = new Date().toISOString();
    } else {
      // Product has never been ordered, safe to completely remove from catalog file
      this.products.splice(index, 1);
    }

    this.saveProducts();
    return true;
  }

  public deductStock(productIdOrSku: string, quantity: number): boolean {
    if (!productIdOrSku || !Number.isSafeInteger(quantity) || quantity <= 0) {
      return false;
    }

    this.reloadFromDisk();

    const term = productIdOrSku.trim().toLowerCase();
    const product = this.products.find(
      (p) => ((p.id && p.id.toLowerCase() === term) || (p.sku && p.sku.toLowerCase() === term)) && p.isActive !== false
    );

    if (!product || (product.totalStock ?? 0) < quantity) {
      return false;
    }

    product.totalStock = (product.totalStock ?? 0) - quantity;
    this.saveProducts();
    return true;
  }

  public restoreStock(productIdOrSku: string, quantity: number): boolean {
    if (!productIdOrSku || !Number.isSafeInteger(quantity) || quantity <= 0) {
      return false;
    }

    this.reloadFromDisk();

    const term = productIdOrSku.trim().toLowerCase();
    const product = this.products.find(
      (p) => (p.id && p.id.toLowerCase() === term) || (p.sku && p.sku.toLowerCase() === term)
    );

    if (!product) {
      return false;
    }

    product.totalStock = (product.totalStock ?? 0) + quantity;
    this.saveProducts();
    return true;
  }

  public clearAllProducts(): void {
    this.products = [];
    this.saveProducts();
  }
}

export const webCatalogStore = new WebCatalogStore();
