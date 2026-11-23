// ============================================================
// Gorkhacart — Nepal Tax System Calculation Engine
//
// Compliant with:
// - Value Added Tax Act, 2052 (Nepal VAT Act 1996)
// - Schedule 1 (VAT-Exempt Commodities)
// - Excise Act, 2058 (Nepal Excise Duty & Finance Act)
// - Inland Revenue Department (IRD Nepal) HS Coding System
// ============================================================

export interface NepalTaxCalculation {
  category: string;
  basePrice: number;
  vatRate: number; // e.g. 0.13 or 0.00
  vatAmount: number;
  exciseRate: number; // e.g. 0.05 or 0.10 or 0.00
  exciseAmount: number;
  totalTax: number;
  customerMrp: number; // basePrice + totalTax
  isVatExempt: boolean;
  legalBasis: string;
  irdHsCode: string;
  taxNotes: string;
}

export interface CategoryTaxProfile {
  category: string;
  vatRate: number;
  exciseRate: number;
  isVatExempt: boolean;
  irdHsCode: string;
  legalBasis: string;
  taxNotes: string;
}

export const NEPAL_CATEGORY_TAX_PROFILES: Record<string, CategoryTaxProfile> = {
  "Gifts & Souvenirs": {
    category: "Gifts & Souvenirs",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-7117.90",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Handicrafts, gift hampers, commemorative statues and celebration gifts attract 13% VAT with 0% excise duty."
  },
  "Electronic Devices": {
    category: "Electronic Devices",
    vatRate: 0.13,
    exciseRate: 0.05,
    isVatExempt: false,
    irdHsCode: "HS-8517.13",
    legalBasis: "Nepal VAT Act 2052 + Finance Act (5% Tech / Telecom Infrastructure Cess)",
    taxNotes: "Smartphones, laptops, and smart electronic devices are taxed at 13% VAT plus 5% telecommunications infrastructure duty."
  },
  "Electronic Accessories": {
    category: "Electronic Accessories",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-8518.30",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Earbuds, cables, chargers, and peripheral accessories incur standard 13% VAT."
  },
  "Groceries & Pets": {
    category: "Groceries & Pets",
    vatRate: 0.00,
    exciseRate: 0.00,
    isVatExempt: true,
    irdHsCode: "HS-0405.90",
    legalBasis: "Nepal VAT Act 2052, Schedule 1 (Exempt List: Basic Agricultural & Dairy Produce)",
    taxNotes: "Pure ghee, raw tea, organic pulses, rice, and traditional Nepali agricultural staples are 0% VAT exempt under Schedule 1."
  },
  "Women's Fashion": {
    category: "Women's Fashion",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-6204.42",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Kurtis, sarees, handloom Palpali Dhaka shawls, and western wear carry standard 13% VAT."
  },
  "Men's Fashion": {
    category: "Men's Fashion",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-6203.42",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Apparel, ethnic Daura Suruwal, shirts, and casual wear are subject to 13% VAT."
  },
  "Watches & Accessories": {
    category: "Watches & Accessories",
    vatRate: 0.13,
    exciseRate: 0.10,
    isVatExempt: false,
    irdHsCode: "HS-9102.21",
    legalBasis: "Nepal VAT Act 2052 + Nepal Finance Act (10% Luxury Goods Excise Surcharge)",
    taxNotes: "Premium watches, sunglasses, and precious jewelry attract 13% VAT plus 10% luxury excise duty."
  },
  "Health & Beauty": {
    category: "Health & Beauty",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-3304.99",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Skincare, cosmetics, and wellness formulations incur standard 13% VAT."
  },
  "TV & Home Appliances": {
    category: "TV & Home Appliances",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-8528.72",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Smart TVs, refrigerators, and kitchen appliances are taxed at 13% VAT."
  },
  "Sports & Outdoor": {
    category: "Sports & Outdoor",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-4202.92",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Trekking gear, camping equipment, and gym accessories carry standard 13% VAT."
  },
  "Home & Lifestyle": {
    category: "Home & Lifestyle",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-6302.21",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Bedding, home decor, cookware, and domestic furnishings carry standard 13% VAT."
  },
  "Babies & Toys": {
    category: "Babies & Toys",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-9503.00",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Toys, educational games, and baby accessories incur standard 13% VAT."
  },
  "Motors, Tools & DIY": {
    category: "Motors, Tools & DIY",
    vatRate: 0.13,
    exciseRate: 0.00,
    isVatExempt: false,
    irdHsCode: "HS-8205.59",
    legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
    taxNotes: "Hardware, automotive parts, and power tools carry standard 13% VAT."
  },
  "Books & Stationery": {
    category: "Books & Stationery",
    vatRate: 0.00,
    exciseRate: 0.00,
    isVatExempt: true,
    irdHsCode: "HS-4901.99",
    legalBasis: "Nepal VAT Act 2052, Schedule 1 (Exempt List: Books & Educational Literature)",
    taxNotes: "Books, study materials, and instructional publications are 100% VAT exempt in Nepal."
  }
};

/**
 * Calculate Nepal VAT, Excise, and Total Tax for a given category and price.
 */
export function calculateNepalTax(category: string, basePrice: number): NepalTaxCalculation {
  const normalizedPrice = Math.max(0, Number(basePrice) || 0);
  
  // Find matching profile or default to standard 13% VAT
  const profileKey = Object.keys(NEPAL_CATEGORY_TAX_PROFILES).find(
    (k) => k.toLowerCase() === (category || "").toLowerCase()
  );
  
  const profile = profileKey
    ? NEPAL_CATEGORY_TAX_PROFILES[profileKey]
    : {
        category: category || "General Merchandise",
        vatRate: 0.13,
        exciseRate: 0.00,
        isVatExempt: false,
        irdHsCode: "HS-9999.00",
        legalBasis: "Nepal VAT Act 2052, Section 7(1) — Standard 13% VAT",
        taxNotes: "Standard Nepali commercial rate applied."
      };

  const vatAmount = profile.isVatExempt ? 0 : Math.round(normalizedPrice * profile.vatRate);
  const exciseAmount = Math.round(normalizedPrice * profile.exciseRate);
  const totalTax = vatAmount + exciseAmount;
  const customerMrp = normalizedPrice + totalTax;

  return {
    category: profile.category,
    basePrice: normalizedPrice,
    vatRate: profile.vatRate,
    vatAmount,
    exciseRate: profile.exciseRate,
    exciseAmount,
    totalTax,
    customerMrp,
    isVatExempt: profile.isVatExempt,
    legalBasis: profile.legalBasis,
    irdHsCode: profile.irdHsCode,
    taxNotes: profile.taxNotes,
  };
}
