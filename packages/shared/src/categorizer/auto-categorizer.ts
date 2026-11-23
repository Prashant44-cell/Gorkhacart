// ============================================================
// Gorkhacart — Smart Auto-Categorization Engine
//
// Automatically infers product categories and subcategories
// from item titles and descriptions (e.g. gift items -> "Gifts & Souvenirs")
// ============================================================

import { calculateNepalTax, NepalTaxCalculation } from "../tax/nepal-tax";

export interface ClassificationResult {
  category: string;
  subcategory: string;
  confidence: number; // percentage 0-100
  matchedKeywords: string[];
  taxCalculation: NepalTaxCalculation;
  explanation: string;
}

interface CategoryRule {
  category: string;
  defaultSubcategory: string;
  weight: number;
  keywords: string[];
  subcategories: { name: string; keywords: string[] }[];
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: "Gifts & Souvenirs",
    defaultSubcategory: "Handicrafts & Cultural Souvenirs",
    weight: 1.3, // Prioritize gift signals when gift/present/souvenir is mentioned
    keywords: [
      "gift", "gifts", "present", "presents", "souvenir", "souvenirs", "statue", "statues",
      "hamper", "hampers", "birthday", "anniversary", "wedding gift", "thank you",
      "card", "cards", "greeting", "handicraft", "handicrafts", "singing bowl", "prayer flag",
      "thangka", "khukuri", "woodcraft", "carving", "sandalwood", "keepsake", "memorabilia",
      "trophy", "medal", "bouquet", "flower box", "chocolates gift", "customised gift",
      "personalized", "buddha", "ganesh statue", "felt craft", "handmade gift", "gift box",
      "memento", "corporate gift", "token of love", "photo frame"
    ],
    subcategories: [
      {
        name: "Handicrafts & Cultural Souvenirs",
        keywords: ["statue", "singing bowl", "thangka", "khukuri", "woodcraft", "carving", "prayer flag", "buddha", "ganesh", "sandalwood"]
      },
      {
        name: "Celebration & Festival Gifts",
        keywords: ["hamper", "birthday", "anniversary", "wedding", "card", "greeting", "bouquet", "gift box", "token of love"]
      },
      {
        name: "Nepali Heritage & Handloom Gifts",
        keywords: ["pashmina", "felt craft", "dhaka set", "handmade", "cultural", "nepali souvenir"]
      }
    ]
  },
  {
    category: "Electronic Devices",
    defaultSubcategory: "Smartphones & Tablets",
    weight: 1.1,
    keywords: [
      "phone", "smartphone", "iphone", "samsung galaxy", "redmi", "xiaomi", "realme", "oneplus",
      "laptop", "notebook", "macbook", "thinkpad", "desktop", "monitor", "display",
      "tablet", "ipad", "camera", "dslr", "drone", "cctv", "gaming pc", "ultrabook",
      "cpu", "gpu", "graphics card", "workstation"
    ],
    subcategories: [
      { name: "Smartphones & Tablets", keywords: ["phone", "smartphone", "iphone", "samsung", "redmi", "xiaomi", "tablet", "ipad"] },
      { name: "Laptops & Desktops", keywords: ["laptop", "macbook", "desktop", "monitor", "pc", "gaming laptop"] },
      { name: "Cameras & Drones", keywords: ["camera", "dslr", "drone", "cctv"] }
    ]
  },
  {
    category: "Electronic Accessories",
    defaultSubcategory: "Audio Gear",
    weight: 1.0,
    keywords: [
      "earbud", "earbuds", "headphone", "headphones", "tws", "earphone", "earphones",
      "charger", "charging", "cable", "power bank", "powerbank", "adapter", "usb-c", "type-c",
      "lightning", "mouse", "keyboard", "screen protector", "phone case", "tripod",
      "bluetooth speaker", "speaker", "soundbar", "flash drive", "pendrive", "sd card", "external ssd"
    ],
    subcategories: [
      { name: "Audio Gear", keywords: ["earbud", "earbuds", "tws", "headphone", "speaker", "soundbar", "bluetooth"] },
      { name: "Mobile & Computer Accessories", keywords: ["charger", "cable", "power bank", "mouse", "keyboard", "case", "ssd"] }
    ]
  },
  {
    category: "Groceries & Pets",
    defaultSubcategory: "Daily Nepali Groceries",
    weight: 1.1,
    keywords: [
      "ghee", "cow ghee", "tea", "coffee", "honey", "spices", "masala", "organic", "pickle", "achaar",
      "rice", "basmati", "daal", "lentil", "pulse", "oil", "mustard oil", "dry fruit", "almond",
      "cashew", "walnut", "flour", "atta", "wheat", "pet food", "dog food", "cat food", "snack",
      "chocolate", "wafer", "beverage", "herbal tea", "turmeric", "cardamom", "ilam tea"
    ],
    subcategories: [
      { name: "Daily Nepali Groceries", keywords: ["ghee", "tea", "rice", "daal", "spices", "masala", "oil", "organic", "honey"] },
      { name: "Snacks & Drinks", keywords: ["snack", "dry fruit", "nuts", "chocolate", "beverage", "juice"] },
      { name: "Pet Supplies", keywords: ["pet", "dog food", "cat food", "pet toys"] }
    ]
  },
  {
    category: "Women's Fashion",
    defaultSubcategory: "Traditional & Ethnic Wear",
    weight: 1.0,
    keywords: [
      "saree", "sari", "kurti", "kurta", "lehenga", "shawl", "dhaka shawl", "choli",
      "dupatta", "dress", "gown", "top", "blouse", "heels", "sandals", "women handbag",
      "clutch", "purse", "women jacket", "skirt", "women jeans"
    ],
    subcategories: [
      { name: "Traditional & Ethnic Wear", keywords: ["saree", "kurti", "lehenga", "dhaka shawl", "choli", "dupatta"] },
      { name: "Western Clothing", keywords: ["dress", "gown", "top", "blouse", "skirt"] },
      { name: "Shoes & Bags", keywords: ["handbag", "clutch", "heels", "sandals"] }
    ]
  },
  {
    category: "Men's Fashion",
    defaultSubcategory: "Top Wear",
    weight: 1.0,
    keywords: [
      "shirt", "t-shirt", "tshirt", "polo", "hoodie", "sweatshirt", "jacket", "windbreaker",
      "jeans", "denim", "trousers", "joggers", "cargo", "daura suruwal", "dhaka topi",
      "sneakers", "leather shoes", "men wallet", "belt", "men shorts"
    ],
    subcategories: [
      { name: "Top Wear", keywords: ["shirt", "t-shirt", "tshirt", "polo", "hoodie", "jacket"] },
      { name: "Bottom Wear", keywords: ["jeans", "trousers", "joggers", "cargo", "shorts"] },
      { name: "Footwear & Accessories", keywords: ["sneakers", "leather shoes", "wallet", "belt", "daura suruwal", "dhaka topi"] }
    ]
  },
  {
    category: "Watches & Accessories",
    defaultSubcategory: "Watches",
    weight: 1.0,
    keywords: [
      "watch", "wristwatch", "chronograph", "smart watch", "luxury watch", "sunglasses",
      "shades", "spectacles", "jewelry", "necklace", "earrings", "ring", "gold jewelry", "silver jewelry"
    ],
    subcategories: [
      { name: "Watches", keywords: ["watch", "wristwatch", "chronograph", "smart watch"] },
      { name: "Eyewear & Jewelry", keywords: ["sunglasses", "jewelry", "necklace", "earrings", "ring"] }
    ]
  },
  {
    category: "Health & Beauty",
    defaultSubcategory: "Skincare Essentials",
    weight: 1.0,
    keywords: [
      "cream", "lotion", "moisturizer", "sunscreen", "serum", "cleanser", "face wash",
      "shampoo", "conditioner", "hair oil", "hair styling", "lipstick", "lip balm",
      "perfume", "body spray", "mist", "fragrance", "soap", "skincare", "ayurvedic", "herbal"
    ],
    subcategories: [
      { name: "Skincare Essentials", keywords: ["cream", "lotion", "sunscreen", "serum", "cleanser", "face wash"] },
      { name: "Hair Care", keywords: ["shampoo", "conditioner", "hair oil"] },
      { name: "Makeup & Fragrances", keywords: ["lipstick", "perfume", "fragrance", "makeup"] }
    ]
  },
  {
    category: "TV & Home Appliances",
    defaultSubcategory: "Televisions & Video",
    weight: 1.0,
    keywords: [
      "tv", "television", "smart tv", "led tv", "refrigerator", "fridge", "freezer",
      "washing machine", "air conditioner", "inverter ac", "air fryer", "microwave",
      "blender", "mixer grinder", "induction", "infrared cooker", "electric kettle", "rice cooker", "heater"
    ],
    subcategories: [
      { name: "Televisions & Video", keywords: ["tv", "television", "smart tv", "led tv"] },
      { name: "Large Appliances", keywords: ["refrigerator", "fridge", "washing machine", "air conditioner"] },
      { name: "Kitchen Appliances", keywords: ["air fryer", "microwave", "blender", "mixer", "induction", "kettle", "rice cooker"] }
    ]
  },
  {
    category: "Sports & Outdoor",
    defaultSubcategory: "Trekking & Camping in Nepal",
    weight: 1.0,
    keywords: [
      "backpack", "rucksack", "trekking", "hiking", "tent", "sleeping bag", "down jacket",
      "windcheater", "trekking pole", "headlamp", "boots", "gym", "dumbbell", "weights",
      "resistance band", "yoga mat", "bicycle", "cycling", "climbing"
    ],
    subcategories: [
      { name: "Trekking & Camping in Nepal", keywords: ["backpack", "rucksack", "trekking", "hiking", "tent", "sleeping bag", "pole"] },
      { name: "Fitness & Gym Equipment", keywords: ["gym", "dumbbell", "yoga mat", "cycling"] }
    ]
  },
  {
    category: "Home & Lifestyle",
    defaultSubcategory: "Bedding & Bath",
    weight: 0.9,
    keywords: [
      "bedsheet", "pillow", "blanket", "wool blanket", "towel", "bath mat", "cookware",
      "pan", "pot", "cutlery", "dinnerware", "water purifier", "curtain", "carpet", "rug",
      "wall decor", "storage box", "organizer", "furniture"
    ],
    subcategories: [
      { name: "Bedding & Bath", keywords: ["bedsheet", "blanket", "pillow", "towel"] },
      { name: "Kitchen & Dining", keywords: ["cookware", "pan", "pot", "cutlery", "water purifier"] },
      { name: "Home Decor & Storage", keywords: ["curtain", "rug", "wall decor", "storage box", "organizer"] }
    ]
  },
  {
    category: "Babies & Toys",
    defaultSubcategory: "Baby Care Essentials",
    weight: 1.0,
    keywords: [
      "diaper", "baby wipe", "baby lotion", "feeding bottle", "baby bath", "stroller",
      "toy", "toys", "doll", "action figure", "puzzle", "board game", "rc car", "remote control", "educational toy"
    ],
    subcategories: [
      { name: "Baby Care Essentials", keywords: ["diaper", "wipes", "lotion", "bottle", "stroller"] },
      { name: "Toys & Games", keywords: ["toy", "doll", "puzzle", "board game", "rc car"] }
    ]
  },
  {
    category: "Motors, Tools & DIY",
    defaultSubcategory: "Motorcycle & Car Care",
    weight: 1.0,
    keywords: [
      "helmet", "riding gloves", "biking jacket", "engine oil", "car wash", "car shampoo",
      "drill", "power tool", "screwdriver", "wrench", "toolbox", "pressure washer"
    ],
    subcategories: [
      { name: "Motorcycle & Car Care", keywords: ["helmet", "riding", "engine oil", "car wash"] },
      { name: "Power & Hand Tools", keywords: ["drill", "power tool", "screwdriver", "toolbox"] }
    ]
  },
  {
    category: "Books & Stationery",
    defaultSubcategory: "Books & Literature",
    weight: 1.0,
    keywords: [
      "book", "novel", "textbook", "dictionary", "stationery", "notebook", "diary",
      "pen", "pencil", "journal", "sketchbook", "paper"
    ],
    subcategories: [
      { name: "Books & Literature", keywords: ["book", "novel", "textbook", "dictionary"] },
      { name: "Stationery & Office Supplies", keywords: ["stationery", "notebook", "pen", "diary"] }
    ]
  }
];

/**
 * Classifies an item based on its name and description.
 */
export function classifyItem(name: string, description: string = "", basePrice: number = 1000): ClassificationResult {
  const combinedText = `${name} ${description}`.toLowerCase();
  const normalizedWords = combinedText.split(/[\s,.\-_/\\()]+/).filter(Boolean);

  let bestMatch: CategoryRule = CATEGORY_RULES[0];
  let highestScore = -1;
  let detectedSubcategory = CATEGORY_RULES[0].defaultSubcategory;
  let matchedKeywordsForBest: string[] = [];

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    const matchedSet = new Set<string>();

    for (const kw of rule.keywords) {
      if (kw.includes(" ")) {
        // Multi-word keyword (e.g. "gift box", "singing bowl", "prayer flag")
        if (combinedText.includes(kw)) {
          score += 4 * rule.weight;
          matchedSet.add(kw);
        }
      } else {
        // Single word match in name has higher weight than in description
        const inName = name.toLowerCase().includes(kw);
        const inDesc = description.toLowerCase().includes(kw);

        if (inName) {
          score += 3 * rule.weight;
          matchedSet.add(kw);
        } else if (inDesc) {
          score += 1.5 * rule.weight;
          matchedSet.add(kw);
        }
      }
    }

    if (score > highestScore) {
      highestScore = score;
      bestMatch = rule;
      matchedKeywordsForBest = Array.from(matchedSet);

      // Determine subcategory
      let bestSub = rule.defaultSubcategory;
      let maxSubScore = 0;
      for (const sub of rule.subcategories) {
        let subScore = 0;
        for (const subKw of sub.keywords) {
          if (combinedText.includes(subKw)) subScore++;
        }
        if (subScore > maxSubScore) {
          maxSubScore = subScore;
          bestSub = sub.name;
        }
      }
      detectedSubcategory = bestSub;
    }
  }

  // If no keywords matched, default to Gifts & Souvenirs if "gift" or default general
  const finalCategory = highestScore > 0 ? bestMatch.category : "Gifts & Souvenirs";
  const confidence = highestScore > 0 ? Math.min(99, Math.round(55 + Math.min(44, highestScore * 5))) : 50;

  const taxCalculation = calculateNepalTax(finalCategory, basePrice);

  const explanation = matchedKeywordsForBest.length > 0
    ? `Automatically matched keywords: "${matchedKeywordsForBest.slice(0, 4).join('", "')}". Categorized as "${finalCategory}".`
    : `Identified general merchandise. Defaulted to "${finalCategory}" with Nepal ${Math.round(taxCalculation.vatRate * 100)}% VAT.`;

  return {
    category: finalCategory,
    subcategory: detectedSubcategory,
    confidence,
    matchedKeywords: matchedKeywordsForBest,
    taxCalculation,
    explanation,
  };
}
