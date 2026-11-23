import { describe, it, expect, beforeEach } from "vitest";
import { webCatalogStore } from "./catalog-store";
import fs from "fs";
import path from "path";

describe("Catalog Store & State-Wise Offer Purge", () => {
  beforeEach(() => {
    webCatalogStore.clearAllProducts();
  });

  it("should return an empty array when getProducts() is called", () => {
    const products = webCatalogStore.getProducts();
    expect(products).toEqual([]);
    expect(products.length).toBe(0);
  });

  it("should not return any festive products in getProducts()", () => {
    const products = webCatalogStore.getProducts();
    const festiveIds = [
      "festive-koshi-tea-pack",
      "festive-mithila-art-frame",
      "festive-newari-paubha-art",
      "festive-sukuti-khasi-gandaki",
      "festive-lumbini-brass-buddha",
      "festive-jumla-organic-apples",
      "festive-tharu-handwoven-basket",
    ];

    for (const id of festiveIds) {
      expect(products.some((p) => p.id === id)).toBe(false);
      expect(webCatalogStore.getProductByIdOrSku(id)).toBeUndefined();
    }
  });

  it("should return an empty array of active categories when store is empty", () => {
    const categories = webCatalogStore.getActiveCategories();
    expect(categories).toEqual([]);
  });

  it("should support adding a product, retrieving it, and clearing all products back to empty", () => {
    const created = webCatalogStore.addProduct({
      name: "Nepali Woolen Shawl",
      category: "Women's Fashion",
      basePrice: 2500,
      description: "Warm woolen shawl handcrafted in Kathmandu.",
    });

    expect(created.id).toBeDefined();
    expect(created.name).toBe("Nepali Woolen Shawl");
    expect(webCatalogStore.getProducts().length).toBe(1);

    const retrieved = webCatalogStore.getProductByIdOrSku(created.id);
    expect(retrieved).toBeDefined();
    expect(retrieved?.name).toBe("Nepali Woolen Shawl");

    // Clear all
    webCatalogStore.clearAllProducts();
    expect(webCatalogStore.getProducts()).toEqual([]);
  });

  it("should atomically deduct stock when available and reject overselling", () => {
    const product = webCatalogStore.addProduct({
      name: "Limited Khukuri",
      category: "Handicrafts & Art",
      basePrice: 4500,
      totalStock: 5,
    });

    // Deduct 2 units
    const success1 = webCatalogStore.deductStock(product.id, 2);
    expect(success1).toBe(true);
    expect(webCatalogStore.getProductByIdOrSku(product.id)?.totalStock).toBe(3);

    // Deduct 3 units
    const success2 = webCatalogStore.deductStock(product.id, 3);
    expect(success2).toBe(true);
    expect(webCatalogStore.getProductByIdOrSku(product.id)?.totalStock).toBe(0);

    // Attempting to deduct 1 more unit should fail (no overselling)
    const success3 = webCatalogStore.deductStock(product.id, 1);
    expect(success3).toBe(false);
    expect(webCatalogStore.getProductByIdOrSku(product.id)?.totalStock).toBe(0);

    // Restore 2 units on cancellation
    const restored = webCatalogStore.restoreStock(product.id, 2);
    expect(restored).toBe(true);
    expect(webCatalogStore.getProductByIdOrSku(product.id)?.totalStock).toBe(2);
  });
});
