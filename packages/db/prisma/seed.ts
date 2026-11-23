// ============================================================
// Gorkhacart — Database Seed
// Populates the database with test categories, products, and inventory
// ============================================================

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Gorkhacart database...\n");

  // ── Categories ──────────────────────────────────────────────
  const gpu = await prisma.category.upsert({
    where: { slug: "gpu" },
    update: {},
    create: {
      name: "Graphics Cards",
      slug: "gpu",
      description: "Desktop and workstation GPUs",
    },
  });

  const cpu = await prisma.category.upsert({
    where: { slug: "cpu" },
    update: {},
    create: {
      name: "Processors",
      slug: "cpu",
      description: "Desktop and server CPUs",
    },
  });

  const ssd = await prisma.category.upsert({
    where: { slug: "ssd" },
    update: {},
    create: {
      name: "Solid State Drives",
      slug: "ssd",
      description: "NVMe and SATA SSDs",
    },
  });

  const ram = await prisma.category.upsert({
    where: { slug: "ram" },
    update: {},
    create: {
      name: "Memory",
      slug: "ram",
      description: "Desktop and laptop RAM modules",
    },
  });

  console.log("✅ Categories created");

  // ── Spec Definitions ────────────────────────────────────────
  const specDefs = [
    // GPU specs
    { categoryId: gpu.id, specKey: "vram_gb", displayName: "VRAM (GB)", dataType: "int", unit: "GB", filterable: true, extractedColumn: "spec_vram_gb", sortOrder: 1 },
    { categoryId: gpu.id, specKey: "clock_speed_mhz", displayName: "Clock Speed (MHz)", dataType: "int", unit: "MHz", filterable: true, extractedColumn: "spec_clock_speed_mhz", sortOrder: 2 },
    { categoryId: gpu.id, specKey: "tdp_watts", displayName: "TDP (W)", dataType: "int", unit: "W", filterable: true, extractedColumn: "spec_tdp_watts", sortOrder: 3 },
    { categoryId: gpu.id, specKey: "benchmark_score", displayName: "Benchmark Score", dataType: "int", unit: null, filterable: true, extractedColumn: "spec_benchmark_score", sortOrder: 4 },
    // CPU specs
    { categoryId: cpu.id, specKey: "clock_speed_mhz", displayName: "Base Clock (MHz)", dataType: "int", unit: "MHz", filterable: true, extractedColumn: "spec_clock_speed_mhz", sortOrder: 1 },
    { categoryId: cpu.id, specKey: "tdp_watts", displayName: "TDP (W)", dataType: "int", unit: "W", filterable: true, extractedColumn: "spec_tdp_watts", sortOrder: 2 },
    { categoryId: cpu.id, specKey: "benchmark_score", displayName: "Benchmark Score", dataType: "int", unit: null, filterable: true, extractedColumn: "spec_benchmark_score", sortOrder: 3 },
    // SSD specs
    { categoryId: ssd.id, specKey: "storage_gb", displayName: "Capacity (GB)", dataType: "int", unit: "GB", filterable: true, extractedColumn: "spec_storage_gb", sortOrder: 1 },
    // RAM specs
    { categoryId: ram.id, specKey: "ram_gb", displayName: "Capacity (GB)", dataType: "int", unit: "GB", filterable: true, extractedColumn: "spec_ram_gb", sortOrder: 1 },
    { categoryId: ram.id, specKey: "clock_speed_mhz", displayName: "Speed (MHz)", dataType: "int", unit: "MHz", filterable: true, extractedColumn: "spec_clock_speed_mhz", sortOrder: 2 },
  ];

  for (const def of specDefs) {
    await prisma.specDefinition.upsert({
      where: {
        categoryId_specKey: {
          categoryId: def.categoryId,
          specKey: def.specKey,
        },
      },
      update: {},
      create: {
        ...def,
        enumValues: [],
      },
    });
  }

  console.log("✅ Spec definitions created");

  // ── Products ────────────────────────────────────────────────
  const products = [
    {
      name: "NVIDIA GeForce RTX 4090",
      sku: "GPU-RTX4090-24G",
      categoryId: gpu.id,
      brand: "NVIDIA",
      priceCents: BigInt(159999),
      description: "The ultimate GeForce GPU with 24GB GDDR6X and Ada Lovelace architecture.",
      specVramGb: 24,
      specClockSpeedMhz: 2520,
      specTdpWatts: 450,
      specBenchmarkScore: 38929,
      specsExtended: {
        memory_type: "GDDR6X",
        memory_bus: "384-bit",
        cuda_cores: 16384,
        ray_tracing: true,
        pcie_version: "4.0 x16",
        display_outputs: ["3x DisplayPort 1.4a", "1x HDMI 2.1"],
        recommended_psu_watts: 850,
        length_mm: 336,
      },
      specVerified: true,
      specSource: "manufacturer",
      imageUrls: [],
      volumetricWeightGrams: 2800,
      totalQuantity: 5,
    },
    {
      name: "AMD Radeon RX 7900 XTX",
      sku: "GPU-RX7900XTX-24G",
      categoryId: gpu.id,
      brand: "AMD",
      priceCents: BigInt(99999),
      description: "AMD's flagship RDNA 3 GPU with 24GB GDDR6 memory.",
      specVramGb: 24,
      specClockSpeedMhz: 2500,
      specTdpWatts: 355,
      specBenchmarkScore: 33444,
      specsExtended: {
        memory_type: "GDDR6",
        memory_bus: "384-bit",
        stream_processors: 6144,
        ray_tracing: true,
        pcie_version: "4.0 x16",
        display_outputs: ["2x DisplayPort 2.1", "1x HDMI 2.1"],
        recommended_psu_watts: 800,
        length_mm: 287,
      },
      specVerified: true,
      specSource: "manufacturer",
      imageUrls: [],
      volumetricWeightGrams: 2400,
      totalQuantity: 8,
    },
    {
      name: "AMD Ryzen 9 7950X",
      sku: "CPU-R9-7950X",
      categoryId: cpu.id,
      brand: "AMD",
      priceCents: BigInt(54999),
      description: "16-core, 32-thread desktop processor with Zen 4 architecture.",
      specClockSpeedMhz: 4500,
      specTdpWatts: 170,
      specBenchmarkScore: 63266,
      specsExtended: {
        cores: 16,
        threads: 32,
        boost_clock_mhz: 5700,
        socket: "AM5",
        l3_cache_mb: 64,
        memory_support: "DDR5-5200",
        pcie_lanes: 28,
        integrated_graphics: "AMD Radeon Graphics",
        process_node: "5nm",
      },
      specVerified: true,
      specSource: "manufacturer",
      imageUrls: [],
      volumetricWeightGrams: 450,
      totalQuantity: 15,
    },
    {
      name: "Samsung 990 Pro 2TB NVMe",
      sku: "SSD-990PRO-2TB",
      categoryId: ssd.id,
      brand: "Samsung",
      priceCents: BigInt(16999),
      description: "PCIe 4.0 NVMe M.2 SSD with sequential read up to 7,450 MB/s.",
      specStorageGb: 2000,
      specBenchmarkScore: 18500,
      specsExtended: {
        interface: "PCIe 4.0 x4",
        form_factor: "M.2 2280",
        sequential_read_mbs: 7450,
        sequential_write_mbs: 6900,
        random_read_iops: 1400000,
        random_write_iops: 1550000,
        endurance_tbw: 1200,
        nand_type: "V-NAND TLC",
        controller: "Samsung Pascal",
        dram_cache: true,
      },
      specVerified: true,
      specSource: "manufacturer",
      imageUrls: [],
      volumetricWeightGrams: 50,
      totalQuantity: 25,
    },
    {
      name: "G.Skill Trident Z5 RGB 32GB DDR5-6000",
      sku: "RAM-TZ5-32G-6000",
      categoryId: ram.id,
      brand: "G.Skill",
      priceCents: BigInt(11999),
      description: "2x16GB DDR5-6000 CL30 desktop memory kit with RGB lighting.",
      specRamGb: 32,
      specClockSpeedMhz: 6000,
      specsExtended: {
        kit_config: "2x16GB",
        memory_type: "DDR5",
        cas_latency: 30,
        voltage: 1.35,
        xmp_support: true,
        heat_spreader: true,
        rgb: true,
        height_mm: 42,
      },
      specVerified: true,
      specSource: "manufacturer",
      imageUrls: [],
      volumetricWeightGrams: 200,
      totalQuantity: 20,
    },
  ];

  for (const product of products) {
    const { totalQuantity, ...productData } = product;

    const created = await prisma.product.upsert({
      where: { sku: productData.sku },
      update: {},
      create: productData,
    });

    await prisma.inventory.upsert({
      where: { sku: created.sku },
      update: {},
      create: {
        productId: created.id,
        sku: created.sku,
        totalQuantity,
        availableQuantity: totalQuantity,
        reservedQuantity: 0,
      },
    });
  }

  console.log(`✅ ${products.length} products created with inventory`);
  console.log("\n🎉 Seed complete!\n");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("Seed error:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
