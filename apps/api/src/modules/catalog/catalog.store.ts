// ============================================================
// Gorkhacart — Catalog & Seller Data Store
//
// Persistent JSON-backed storage with instant fallback.
// Products start completely empty as requested by user.
// ============================================================

import fs from "fs";
import path from "path";
import { Product, SellerShop, calculateNepalTax, classifyItem } from "@gorkhakart/shared";

const DATA_DIR = path.join(process.cwd(), "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const SELLERS_FILE = path.join(DATA_DIR, "sellers.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch (e) {
    // ignore
  }
}

// Initial Seller Shops representing diverse Nepali sellers
const INITIAL_SELLERS: SellerShop[] = [
  {
    id: "shop-himalayan-gifts",
    name: "Himalayan Handicrafts & Gift Emporium",
    ownerName: "Pasang Sherpa",
    email: "pasang@himalayangifts.np",
    phone: "9841234567",
    city: "Kathmandu (Boudha / Patan)",
    panNumber: "601248931",
    category: "Gifts & Souvenirs",
    rating: 4.9,
    verified: true
  },
  {
    id: "shop-ktm-tech",
    name: "Kathmandu Tech Zone",
    ownerName: "Bikash Shrestha",
    email: "bikash@ktmtech.np",
    phone: "9851098765",
    city: "Kathmandu (New Road)",
    panNumber: "302914820",
    category: "Electronic Devices",
    rating: 4.8,
    verified: true
  },
  {
    id: "shop-everest-organic",
    name: "Everest Organic Agro Farm",
    ownerName: "Sunita Adhikari",
    email: "sunita@everestorganic.np",
    phone: "9803112233",
    city: "Pokhara / Nuwakot",
    panNumber: "401827461",
    category: "Groceries & Pets",
    rating: 5.0,
    verified: true
  },
  {
    id: "shop-palpali-dhaka",
    name: "Palpali Traditional Dhaka House",
    ownerName: "Manju Shakya",
    email: "manju@palpalidhaka.np",
    phone: "9867001122",
    city: "Palpa / Lalitpur",
    panNumber: "501928472",
    category: "Women's Fashion",
    rating: 4.9,
    verified: true
  }
];

class CatalogStore {
  private products: Product[] = [];
  private sellers: SellerShop[] = [];

  constructor() {
    this.loadData();
  }

  private loadData() {
    // 1. Load sellers
    try {
      if (fs.existsSync(SELLERS_FILE)) {
        const raw = fs.readFileSync(SELLERS_FILE, "utf-8");
        this.sellers = JSON.parse(raw);
      } else {
        this.sellers = [...INITIAL_SELLERS];
        this.saveSellers();
      }
    } catch (e) {
      this.sellers = [...INITIAL_SELLERS];
    }

    // 2. Load products (starts empty as requested: "now remove all the items in this website")
    try {
      if (fs.existsSync(PRODUCTS_FILE)) {
        const raw = fs.readFileSync(PRODUCTS_FILE, "utf-8");
        this.products = JSON.parse(raw);
      } else {
        this.products = [];
        this.saveProducts();
      }
    } catch (e) {
      this.products = [];
    }
  }

  private saveProducts() {
    try {
      fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(this.products, null, 2), "utf-8");
    } catch (e) {
      console.warn("[CatalogStore] Could not write products to disk, keeping in memory.");
    }
  }

  private saveSellers() {
    try {
      fs.writeFileSync(SELLERS_FILE, JSON.stringify(this.sellers, null, 2), "utf-8");
    } catch (e) {
      console.warn("[CatalogStore] Could not write sellers to disk, keeping in memory.");
    }
  }

  // --- Seller Shop Operations ---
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

  // --- Product Operations ---
  public getProducts(filter?: {
    category?: string;
    sellerId?: string;
    query?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: string;
  }): Product[] {
    let list = [...this.products];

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

    return list;
  }

  public getProductByIdOrSku(idOrSku: string): Product | undefined {
    const term = idOrSku.toLowerCase();
    return this.products.find(
      (p) => p.id.toLowerCase() === term || p.sku.toLowerCase() === term
    );
  }

  public addProduct(input: Partial<Product> & { sellerId?: string }): Product {
    const basePrice = Math.max(1, Number(input.basePrice) || 100);
    const name = (input.name || "Untitled Item").trim();
    const description = (input.description || "").trim();

    // 1. Auto-categorize if category is not provided or if auto requested
    let category = input.category;
    let subcategory = input.subcategory;
    if (!category || category === "auto") {
      const classification = classifyItem(name, description, basePrice);
      category = classification.category;
      subcategory = classification.subcategory;
    }

    // 2. Calculate Nepal Tax based on category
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
        "VAT Registration": sellerShop?.panNumber ? `PAN: ${sellerShop.panNumber}` : "Registered"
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

  public deleteProduct(id: string): boolean {
    const initialLen = this.products.length;
    this.products = this.products.filter((p) => p.id !== id && p.sku !== id);
    const removed = this.products.length < initialLen;
    if (removed) {
      this.saveProducts();
    }
    return removed;
  }

  public clearAllProducts(): void {
    this.products = [];
    this.saveProducts();
  }
}

export const catalogStore = new CatalogStore();
