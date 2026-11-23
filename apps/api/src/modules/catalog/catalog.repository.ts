import prisma from "../../shared/db/client";
import { ProductFilterInput } from "@gorkhakart/shared";
import { Prisma } from "@prisma/client";

export async function getProducts(filter: ProductFilterInput) {
  const {
    category,
    brand,
    minPriceCents,
    maxPriceCents,
    minVramGb,
    maxVramGb,
    minClockSpeedMhz,
    maxClockSpeedMhz,
    minStorageGb,
    maxStorageGb,
    minRamGb,
    maxRamGb,
    sortBy,
    sortOrder,
    page,
    pageSize,
  } = filter;

  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (category) {
    where.category = { slug: category };
  }

  if (brand) {
    where.brand = brand;
  }

  if (minPriceCents !== undefined || maxPriceCents !== undefined) {
    where.priceCents = {
      ...(minPriceCents !== undefined && { gte: BigInt(minPriceCents) }),
      ...(maxPriceCents !== undefined && { lte: BigInt(maxPriceCents) }),
    };
  }

  // Spec filters
  if (minVramGb !== undefined || maxVramGb !== undefined) {
    where.specVramGb = {
      ...(minVramGb !== undefined && { gte: minVramGb }),
      ...(maxVramGb !== undefined && { lte: maxVramGb }),
    };
  }
  
  if (minClockSpeedMhz !== undefined || maxClockSpeedMhz !== undefined) {
    where.specClockSpeedMhz = {
      ...(minClockSpeedMhz !== undefined && { gte: minClockSpeedMhz }),
      ...(maxClockSpeedMhz !== undefined && { lte: maxClockSpeedMhz }),
    };
  }

  if (minStorageGb !== undefined || maxStorageGb !== undefined) {
    where.specStorageGb = {
      ...(minStorageGb !== undefined && { gte: minStorageGb }),
      ...(maxStorageGb !== undefined && { lte: maxStorageGb }),
    };
  }

  if (minRamGb !== undefined || maxRamGb !== undefined) {
    where.specRamGb = {
      ...(minRamGb !== undefined && { gte: minRamGb }),
      ...(maxRamGb !== undefined && { lte: maxRamGb }),
    };
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput = {};
  if (sortBy === "price") {
    orderBy.priceCents = sortOrder;
  } else if (sortBy === "benchmark_score") {
    orderBy.specBenchmarkScore = sortOrder;
  } else if (sortBy === "name") {
    orderBy.name = sortOrder;
  } else {
    orderBy.createdAt = sortOrder;
  }

  const skip = (page - 1) * pageSize;
  const take = pageSize;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        category: true,
        inventory: {
          select: {
            availableQuantity: true,
          }
        }
      },
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total };
}

export async function getProductBySku(sku: string) {
  return await prisma.product.findUnique({
    where: { sku, isActive: true },
    include: {
      category: true,
      inventory: {
        select: {
          availableQuantity: true,
        }
      }
    }
  });
}
