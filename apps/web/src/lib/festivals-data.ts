// ============================================================
// Gorkhacart — Nepal Regional & Festive Seasonal Sales Engine
// Comprehensive cultural, geographic & seasonal datasets for all 7 Provinces
// ============================================================

import { Product } from "@gorkhakart/shared";

export interface RegionalFestiveProfile {
  id: "all" | "koshi" | "madhesh" | "bagmati" | "gandaki" | "lumbini" | "karnali" | "sudurpashchim";
  provinceName: string;
  nepaliName: string;
  capital: string;
  culturalHeritage: string;
  activeFestival: string;
  festivalSeason: string;
  greetingNepali: string;
  greetingEnglish: string;
  bannerGradient: string;
  accentBadge: string;
  badgeTextColor: string;
  discountHighlight: string;
  keyDistricts: string[];
  popularTags: string[];
  culturalIcon: string;
  iconBg: string;
}

export const NEPAL_REGIONAL_FESTIVALS: Record<string, RegionalFestiveProfile> = {
  all: {
    id: "all",
    provinceName: "Nationwide Mega Festive",
    nepaliName: "समग्र नेपाल बडा उत्सव",
    capital: "Kathmandu (Federal Hub)",
    culturalHeritage: "Pan-Nepal Heritage across Mechi to Mahakali",
    activeFestival: "Bada Dashain & Tihar Mahotsav (बडा दशैं तथा तिहार महापर्व)",
    festivalSeason: "Autumn / Sharad Ritu (असोज - कार्तिक)",
    greetingNepali: "बडा दशैं, शुभ दीपावली तथा छठ पर्वको हार्दिक मङ्गलमय शुभकामना!",
    greetingEnglish: "Warmest greetings of Vijaya Dashami, Deepawali & Chhath to all Nepali citizens!",
    bannerGradient: "from-sky-700 via-sky-600 to-indigo-800",
    accentBadge: "bg-amber-400 text-amber-950",
    badgeTextColor: "text-amber-300",
    discountHighlight: "Up to 55% OFF Mega Festive Dhamaka across 77 Districts",
    keyDistricts: ["All 77 Districts", "Kathmandu", "Pokhara", "Biratnagar", "Birgunj", "Butwal", "Dhangadhi"],
    popularTags: ["Festive Electronics", "Daura Suruwal & Sarees", "Puja Essentials", "Gift Hampers", "Home Appliances"],
    culturalIcon: "🇳🇵",
    iconBg: "bg-white/20",
  },
  koshi: {
    id: "koshi",
    provinceName: "Koshi Province",
    nepaliName: "कोशी प्रदेश",
    capital: "Biratnagar",
    culturalHeritage: "Kirat & Eastern Himalayan Artisan Traditions",
    activeFestival: "Udhauli & Ubhauli Sakela (उधौली तथा उभौली साकेला)",
    festivalSeason: "Mangsir - Baisakh (मंसिर - बैशाख)",
    greetingNepali: "किरात चाड उधौली-उभौली तथा माघे सङ्क्रान्तिको हार्दिक शुभकामना!",
    greetingEnglish: "Celebrating Kirat cultural harvest with authentic Eastern specialties!",
    bannerGradient: "from-emerald-800 via-teal-700 to-emerald-950",
    accentBadge: "bg-emerald-400 text-emerald-950",
    badgeTextColor: "text-emerald-300",
    discountHighlight: "Up to 40% OFF on Pure Ilam Tea & Eastern Dhaka Weaves",
    keyDistricts: ["Ilam", "Jhapa", "Morang", "Sunsari", "Dhankuta", "Panchthar", "Taplejung", "Bhojpur"],
    popularTags: ["Ilam Orthodox Tea", "Eastern Handloom Dhaka", "Chhurpi", "Large Cardamom", "Silam Sakma"],
    culturalIcon: "🍵",
    iconBg: "bg-emerald-900/40",
  },
  madhesh: {
    id: "madhesh",
    provinceName: "Madhesh Province",
    nepaliName: "मधेश प्रदेश",
    capital: "Janakpurdham",
    culturalHeritage: "Mithila Cultural Heritage & Sacred Sun Worship",
    activeFestival: "Chhath Puja Mahaparva (छठ महापर्व तथा विवाह पञ्चमी)",
    festivalSeason: "Kartik - Mangsir (कार्तिक - मंसिर)",
    greetingNepali: "पवित्र छठ महापर्व तथा मिथिला सांस्कृतिक उत्सवको पावन शुभकामना!",
    greetingEnglish: "May Lord Surya bless your home with prosperity this Chhath Mahaparva!",
    bannerGradient: "from-amber-600 via-orange-600 to-red-700",
    accentBadge: "bg-yellow-300 text-amber-950",
    badgeTextColor: "text-yellow-200",
    discountHighlight: "Up to 45% OFF on Chhath Puja Utensils & Mithila Artwork",
    keyDistricts: ["Dhanusha", "Parsa", "Morang Border", "Siraha", "Saptari", "Rautahat", "Sarlahi", "Bara", "Mahottari"],
    popularTags: ["Mithila Art", "Thekua Brass Moulds", "Bamboo Supa & Koniyan", "Chhath Sarees", "Brass Argha"],
    culturalIcon: "☀️",
    iconBg: "bg-amber-900/40",
  },
  bagmati: {
    id: "bagmati",
    provinceName: "Bagmati Province",
    nepaliName: "बागमती प्रदेश (उपत्यका)",
    capital: "Hetauda / Kathmandu Valley",
    culturalHeritage: "Newari Jatra Traditions, Tamang Heritage & Valley Artisans",
    activeFestival: "Indra Jatra, Dashain-Tihar & Sonam Losar (इन्द्रजात्रा, दशैं-तिहार र ल्होसार)",
    festivalSeason: "Bhadra - Magh (भाद्र - माघ)",
    greetingNepali: "विजया दशमी, शुभ दीपावली, नेपाल संवत् तथा सोनाम ल्होसारको शुभकामना!",
    greetingEnglish: "Heartiest wishes for Nepal Sambat, Dashain-Tihar and Sonam Losar!",
    bannerGradient: "from-rose-800 via-red-700 to-indigo-900",
    accentBadge: "bg-rose-300 text-rose-950",
    badgeTextColor: "text-rose-200",
    discountHighlight: "Up to 50% OFF on Patan Handcrafted Metalware & Festive Tech",
    keyDistricts: ["Kathmandu", "Lalitpur", "Bhaktapur", "Chitwan", "Makwanpur", "Kavre", "Nuwakot", "Dhading"],
    popularTags: ["Patan Singing Bowls", "Traditional Brass Diyo", "Dashain Clothes", "Lokta Paper", "Smart Tech"],
    culturalIcon: "🔔",
    iconBg: "bg-rose-950/40",
  },
  gandaki: {
    id: "gandaki",
    provinceName: "Gandaki Province",
    nepaliName: "गण्डकी प्रदेश",
    capital: "Pokhara",
    culturalHeritage: "Gurung Culture, Annapurna Mountain Crafts & Mustang Orchards",
    activeFestival: "Tamu Losar & Mustang Apple Fest (तमु ल्होसार तथा स्याउ महोत्सव)",
    festivalSeason: "Poush - Chaitra (पुष - चैत)",
    greetingNepali: "तमु ल्होसार तथा गण्डकी पर्यटन महोत्सबको हार्दिक मङ्गलमय शुभकामना!",
    greetingEnglish: "Happy Tamu Losar! Celebrating Himalayan harvest and heritage.",
    bannerGradient: "from-cyan-800 via-sky-700 to-blue-950",
    accentBadge: "bg-sky-300 text-sky-950",
    badgeTextColor: "text-sky-200",
    discountHighlight: "Up to 35% OFF on Mustang Organic Apples & Yak Wool Shawls",
    keyDistricts: ["Kaski (Pokhara)", "Mustang", "Manang", "Gorkha", "Lamjung", "Baglung", "Tanahun", "Syangja"],
    popularTags: ["Mustang Dried Apples", "Gurung Ghalek & Bhangra", "Yak Wool", "Trekking Gear", "Pokhara Crafts"],
    culturalIcon: "🏔️",
    iconBg: "bg-sky-950/40",
  },
  lumbini: {
    id: "lumbini",
    provinceName: "Lumbini Province",
    nepaliName: "लुम्बिनी प्रदेश",
    capital: "Deukhuri (Dang)",
    culturalHeritage: "Tharu Cultural Heritage, Buddha Peace & Palpali Handloom",
    activeFestival: "Maghi Parva & Palpali Mela (माघी महोत्सव तथा पाल्पाली ढाका उत्सव)",
    festivalSeason: "Poush - Magh (पुष - माघ)",
    greetingNepali: "माघी पर्व, थारु नयाँ वर्ष तथा बुद्ध जयन्तीको मङ्गलमय शुभकामना!",
    greetingEnglish: "Celebrating Tharu New Year Maghi and authentic Palpali Dhaka heritage!",
    bannerGradient: "from-amber-700 via-yellow-700 to-stone-900",
    accentBadge: "bg-amber-300 text-amber-950",
    badgeTextColor: "text-amber-200",
    discountHighlight: "Up to 40% OFF on Genuine Palpali Dhaka & Tharu Crafts",
    keyDistricts: ["Rupandehi (Butwal)", "Dang", "Palpa (Tansen)", "Banke (Nepalgunj)", "Kapilvastu", "Bardiya"],
    popularTags: ["Palpali Dhaka Topi", "Tharu Traditional Crafts", "Pure Til Laddu", "Ghyo Chaku", "Handloom Shawls"],
    culturalIcon: "🕊️",
    iconBg: "bg-amber-950/40",
  },
  karnali: {
    id: "karnali",
    provinceName: "Karnali Province",
    nepaliName: "कर्णाली प्रदेश",
    capital: "Birendranagar (Surkhet)",
    culturalHeritage: "Khas Civilization, Alpine Herbal & Organic Himalayan Staples",
    activeFestival: "Khas Masto Parva & Rara Heritage (मस्टो पर्व तथा कर्णाली रैथाने उत्सव)",
    festivalSeason: "Saun - Kartik (साउन - कार्तिक)",
    greetingNepali: "कर्णाली प्रदेशका रैथाने तथा मौलिक सांस्कृतिक चाडपर्वको शुभकामना!",
    greetingEnglish: "Preserving organic heritage with certified Jumli Marsi and herbs!",
    bannerGradient: "from-emerald-900 via-green-800 to-stone-900",
    accentBadge: "bg-emerald-300 text-emerald-950",
    badgeTextColor: "text-emerald-200",
    discountHighlight: "Up to 30% OFF on Organic Jumla Marsi Rice & Raw Walnuts",
    keyDistricts: ["Jumla", "Surkhet", "Dailekh", "Dolpa", "Mugu (Rara)", "Humla", "Kalikot", "Salyan"],
    popularTags: ["Jumli Marsi Rice", "Organic Walnuts", "Karnali Shilajit", "Hand-knitted Wool", "Mountain Herbs"],
    culturalIcon: "🌾",
    iconBg: "bg-emerald-950/40",
  },
  sudurpashchim: {
    id: "sudurpashchim",
    provinceName: "Sudurpashchim Province",
    nepaliName: "सुदूरपश्चिम प्रदेश",
    capital: "Godawari / Dhangadhi",
    culturalHeritage: "Gaura Parva, Deuda Songs & Far-Western Forest Heritage",
    activeFestival: "Gaura Parva & Bisu Parva (गौरा पर्व तथा बिसु महोत्सव)",
    festivalSeason: "Bhadra - Baisakh (भाद्र - बैशाख)",
    greetingNepali: "सुदूरपश्चिमको महान चाड गौरा पर्व तथा देउडा संस्कृतिको शुभकामना!",
    greetingEnglish: "Celebrating the vibrant devotion of Gaura Parva and Deuda traditions!",
    bannerGradient: "from-purple-800 via-violet-700 to-indigo-950",
    accentBadge: "bg-purple-300 text-purple-950",
    badgeTextColor: "text-purple-200",
    discountHighlight: "Up to 35% OFF on Gaura Puja Essentials & Darchula Honey",
    keyDistricts: ["Kailali (Dhangadhi)", "Kanchanpur", "Dadeldhura", "Doti", "Baitadi", "Darchula", "Bajhang", "Achham"],
    popularTags: ["Gaura Biruda Bowls", "Darchula Wild Honey", "Doti Woodcraft", "Far-West Woolen Rugs", "Deuda Attire"],
    culturalIcon: "🪕",
    iconBg: "bg-purple-950/40",
  },
};

export interface FestiveCuratedProduct {
  id: string;
  name: string;
  nepaliName: string;
  provinceId: string;
  festivalTag: string;
  basePrice: number;
  originalPrice: number;
  discountPercent: number;
  category: string;
  brand: string;
  origin: string;
  image: string;
  stockBadge: string;
  description: string;
}

export const REGIONAL_FESTIVE_PRODUCTS: FestiveCuratedProduct[] = [
  // Koshi Province
  {
    id: "fest-koshi-01",
    name: "Ilam First Flush Organic Golden Orthodox Tea (250g)",
    nepaliName: "इलामको अग्र्यानिक गोल्डेन अर्थोडक्स चिया",
    provinceId: "koshi",
    festivalTag: "Udhauli Harvest Special",
    basePrice: 650,
    originalPrice: 850,
    discountPercent: 24,
    category: "Groceries & Pets",
    brand: "Ilam Tea Artisan",
    origin: "Ilam, Koshi Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Fresh Autumn Flush",
    description: "Hand-plucked high-altitude orthodox tea from the misty slopes of Ilam, perfect for festive gift hampers and daily hospitality.",
  },
  {
    id: "fest-koshi-02",
    name: "Authentic Handloom Eastern Dhaka Topi & Shawl Set",
    nepaliName: "पूर्वेली हाते तानबाट बुनेको ढाका टोपी तथा खादा सेट",
    provinceId: "koshi",
    festivalTag: "Sakela Festive Wear",
    basePrice: 1250,
    originalPrice: 1650,
    discountPercent: 24,
    category: "Men's Fashion",
    brand: "Panchthar Dhaka Bunawat",
    origin: "Panchthar, Koshi Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Traditional Artisan Craft",
    description: "Mastercrafted geometric Dhaka weaving handloom set representing eastern Kirat and Limbu cultural identity.",
  },

  // Madhesh Province
  {
    id: "fest-madhesh-01",
    name: "Handmade Mithila Art Wall Painting on Canvas",
    nepaliName: "हस्तनिर्मित मिथिला मधुबनी चित्रकला",
    provinceId: "madhesh",
    festivalTag: "Chhath Puja Mahotsav",
    basePrice: 1800,
    originalPrice: 2600,
    discountPercent: 31,
    category: "Gifts & Souvenirs",
    brand: "Janakpur Mithila Artists",
    origin: "Janakpurdham, Madhesh Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Authentic Folk Heritage",
    description: "Depicting Lord Surya and nature worship, hand-painted by Janakpur artisan women using organic natural pigments.",
  },
  {
    id: "fest-madhesh-02",
    name: "Pure Brass Thekua Mould & Chhath Argha Set",
    nepaliName: "काँस र पित्तलको ठेकुवा साँचो तथा अर्घ्य भाँडो सेट",
    provinceId: "madhesh",
    festivalTag: "Chhath Sacred Puja",
    basePrice: 1100,
    originalPrice: 1450,
    discountPercent: 24,
    category: "Home & Lifestyle",
    brand: "Birgunj Metalworks",
    origin: "Birgunj, Madhesh Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Sacred Brass Vessel",
    description: "Durable carved wooden mould and brass prayer vessel essential for making pure Thekua offerings to the Sun God.",
  },

  // Bagmati Province
  {
    id: "fest-bagmati-01",
    name: "Patan Hand-Hammered 7-Metal Tibetan Singing Bowl",
    nepaliName: "पाटनको सात धातुबाट बनेको हस्तनिर्मित सिङ्गिङ बाउल",
    provinceId: "bagmati",
    festivalTag: "Dashain-Tihar Sacred Gifts",
    basePrice: 2400,
    originalPrice: 3200,
    discountPercent: 25,
    category: "Gifts & Souvenirs",
    brand: "Patan Artisan Guild",
    origin: "Lalitpur, Bagmati Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Hand-Tuned Acoustic",
    description: "Resonant therapeutic singing bowl handcrafted by master Newari coppersmiths in the historic squares of Patan.",
  },
  {
    id: "fest-bagmati-02",
    name: "Traditional Newari Brass Sukunda & Diyo Puja Lamp",
    nepaliName: "परम्परागत नेवारी पित्तलको सुकुन्दा तथा दियो",
    provinceId: "bagmati",
    festivalTag: "Tihar Deepawali Essential",
    basePrice: 1750,
    originalPrice: 2200,
    discountPercent: 20,
    category: "Home & Lifestyle",
    brand: "Bhaktapur Metals",
    origin: "Bhaktapur, Bagmati Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1513297887119-d46091b24bfa?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Auspicious Festival Lamp",
    description: "Ornately carved oil lamp bearing the likeness of Lord Ganesha, lighting up homes across Kathmandu Valley during Tihar.",
  },

  // Gandaki Province
  {
    id: "fest-gandaki-01",
    name: "100% Organic Mustang Dried Apple Slices (200g)",
    nepaliName: "मुस्ताङको अर्गानिक सुकाइएको स्याउ",
    provinceId: "gandaki",
    festivalTag: "Tamu Losar Treat",
    basePrice: 550,
    originalPrice: 700,
    discountPercent: 21,
    category: "Groceries & Pets",
    brand: "Mustang Himalayan Orchard",
    origin: "Marpha, Gandaki Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Natural Himalayan Sun-Dried",
    description: "Naturally dried sweet apple slices from high-altitude orchards in Mustang, ideal for festive healthy snacking.",
  },
  {
    id: "fest-gandaki-02",
    name: "Handwoven Gurung Ghalek & Pure Wool Shawl",
    nepaliName: "हस्तनिर्मित तमु गुरुङ घालेक तथा ऊनी खादा",
    provinceId: "gandaki",
    festivalTag: "Tamu Losar Attire",
    basePrice: 2100,
    originalPrice: 2800,
    discountPercent: 25,
    category: "Women's Fashion",
    brand: "Lamjung Weavers",
    origin: "Lamjung/Pokhara, Gandaki Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Pure Wool Handloom",
    description: "Traditional vibrant Gurung wrap adorned with ethnic embroidery, worn with pride during Losar festivals.",
  },

  // Lumbini Province
  {
    id: "fest-lumbini-01",
    name: "Authentic Palpali Dhaka Topi & Waistcoat Fabric",
    nepaliName: "पाल्पाको सक्कली ढाका टोपी तथा कोटको थान",
    provinceId: "lumbini",
    festivalTag: "Maghi Festival Special",
    basePrice: 1450,
    originalPrice: 1950,
    discountPercent: 26,
    category: "Men's Fashion",
    brand: "Tansen Handloom Co.",
    origin: "Tansen, Lumbini Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Original Tansen Weave",
    description: "Nationally renowned Palpali handwoven Dhaka celebrated for centuries across Nepal as the national headwear.",
  },
  {
    id: "fest-lumbini-02",
    name: "Traditional Tharu Hand-Knotted Bamboo Utility Basket (Daliya)",
    nepaliName: "थारु समुदायको परम्परागत बाँसको डालिया",
    provinceId: "lumbini",
    festivalTag: "Maghi Cultural Craft",
    basePrice: 750,
    originalPrice: 950,
    discountPercent: 21,
    category: "Home & Lifestyle",
    brand: "Dang Tharu Crafts",
    origin: "Dang, Lumbini Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1590402494587-44b71d7772f6?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Eco-Friendly Bamboo",
    description: "Woven by Tharu women in Dang and Bardiya using wild river reed and bamboo, bringing rustic elegance to any home.",
  },

  // Karnali Province
  {
    id: "fest-karnali-01",
    name: "Certified Organic Jumla Marsi Red Rice (1 Kg)",
    nepaliName: "जुम्लाको अर्गानिक रातो मार्सी चामल (१ केजी)",
    provinceId: "karnali",
    festivalTag: "Karnali Heritage Harvest",
    basePrice: 420,
    originalPrice: 550,
    discountPercent: 24,
    category: "Groceries & Pets",
    brand: "Jumla High-Altitude Farmers",
    origin: "Jumla, Karnali Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=800",
    stockBadge: "World's Highest Rice Crop",
    description: "Famous nutritional red rice cultivated at 2,800m altitude in Jumla, renowned for unmatched taste and health benefits.",
  },
  {
    id: "fest-karnali-02",
    name: "Jumla Jumbo Thin-Shelled Organic Walnuts (500g)",
    nepaliName: "जुम्लाको ताजा पातलो बोक्रा भएको ओखर (५०० ग्राम)",
    provinceId: "karnali",
    festivalTag: "Festive Winter Nutrition",
    basePrice: 850,
    originalPrice: 1100,
    discountPercent: 23,
    category: "Groceries & Pets",
    brand: "Karnali Dry Fruits",
    origin: "Jumla, Karnali Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1509914398867-07450a836776?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Easy-Crack Natural Walnut",
    description: "Freshly harvested organic walnuts from the cold high mountains of Jumla, rich in healthy Omega-3 fats.",
  },

  // Sudurpashchim Province
  {
    id: "fest-sudurpashchim-01",
    name: "Sacred Gaura Pancha-Biruda Traditional Brass Bowl",
    nepaliName: "गौरा पर्वको पञ्च-बिरुडा तामा/काँसको भाँडो",
    provinceId: "sudurpashchim",
    festivalTag: "Gaura Parva Sacred",
    basePrice: 1350,
    originalPrice: 1800,
    discountPercent: 25,
    category: "Home & Lifestyle",
    brand: "Dadeldhura Coppersmiths",
    origin: "Dadeldhura, Sudurpashchim Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Pure Ritual Brass",
    description: "Traditional vessel used in Far-Western Nepal to soak the five sacred grains (Biruda) during the sacred Gaura festival.",
  },
  {
    id: "fest-sudurpashchim-02",
    name: "100% Raw Wild Forest Honey from Darchula (500g)",
    nepaliName: "दार्चुलाको भीर मौरीको जंगली मह (५०० ग्राम)",
    provinceId: "sudurpashchim",
    festivalTag: "Himalayan Forest Elixir",
    basePrice: 950,
    originalPrice: 1250,
    discountPercent: 24,
    category: "Groceries & Pets",
    brand: "Darchula Forest Apiary",
    origin: "Darchula, Sudurpashchim Province 🇳🇵",
    image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=80&w=800",
    stockBadge: "Unprocessed Wild Honey",
    description: "Pure unprocessed cliff honey gathered from the pristine sub-alpine forests of Darchula in Far-Western Nepal.",
  },
];

// ============================================================
// Province Navigation Tabs
// ============================================================

export interface ProvinceTab {
  id: "all" | "koshi" | "madhesh" | "bagmati" | "gandaki" | "lumbini" | "karnali" | "sudurpashchim";
  name: string;
  nepaliName: string;
  icon: string;
  shortDesc: string;
}

export const PROVINCE_TABS: ProvinceTab[] = [
  { id: "all", name: "All Nepal", nepaliName: "समग्र नेपाल", icon: "🇳🇵", shortDesc: "Nationwide mega festive deals" },
  { id: "koshi", name: "Koshi", nepaliName: "कोशी", icon: "🍵", shortDesc: "Ilam Tea & Eastern Dhaka" },
  { id: "madhesh", name: "Madhesh", nepaliName: "मधेश", icon: "☀️", shortDesc: "Chhath Puja & Mithila Art" },
  { id: "bagmati", name: "Bagmati", nepaliName: "बागमती", icon: "🔔", shortDesc: "Patan Bowls & Valley Diyo" },
  { id: "gandaki", name: "Gandaki", nepaliName: "गण्डकी", icon: "🏔️", shortDesc: "Mustang Apples & Woolens" },
  { id: "lumbini", name: "Lumbini", nepaliName: "लुम्बिनी", icon: "🕊️", shortDesc: "Palpali Dhaka & Tharu Crafts" },
  { id: "karnali", name: "Karnali", nepaliName: "कर्णाली", icon: "🌾", shortDesc: "Jumla Marsi & Walnuts" },
  { id: "sudurpashchim", name: "Sudurpashchim", nepaliName: "सुदूरपश्चिम", icon: "🪕", shortDesc: "Gaura Biruda & Forest Honey" },
];

// ============================================================
// Conversion & Retrieval Helpers
// ============================================================

export function festiveProductToSharedProduct(fp: FestiveCuratedProduct): Product {
  return {
    id: fp.id,
    name: `${fp.name}`,
    sku: `FEST-${fp.provinceId.toUpperCase()}-${fp.id.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase()}`,
    category: fp.category,
    brand: fp.brand,
    basePrice: fp.basePrice,
    description: `${fp.description} [Origin: ${fp.origin} | Local Area: ${fp.provinceId.toUpperCase()} | Festival: ${fp.festivalTag}]`,
    images: [fp.image],
    isActive: true,
    totalStock: 40,
    madeInNepal: true,
    specs: {
      provinceId: fp.provinceId,
      festivalTag: fp.festivalTag,
      origin: fp.origin,
      originalPrice: fp.originalPrice,
      discountPercent: fp.discountPercent,
      nepaliName: fp.nepaliName,
      stockBadge: fp.stockBadge,
    },
  };
}

export function getFestivalByProvince(provinceId: string): RegionalFestiveProfile {
  return NEPAL_REGIONAL_FESTIVALS[provinceId] || NEPAL_REGIONAL_FESTIVALS.all;
}

export function getFestiveProducts(provinceId?: string): FestiveCuratedProduct[] {
  if (!provinceId || provinceId === "all") {
    return REGIONAL_FESTIVE_PRODUCTS;
  }
  return REGIONAL_FESTIVE_PRODUCTS.filter((p) => p.provinceId === provinceId);
}

export function getAllFestiveSharedProducts(): Product[] {
  return REGIONAL_FESTIVE_PRODUCTS.map(festiveProductToSharedProduct);
}

export function getFestiveSharedProductById(id: string): Product | undefined {
  const cleanId = id.toLowerCase().trim();
  const found = REGIONAL_FESTIVE_PRODUCTS.find(
    (p) => p.id.toLowerCase() === cleanId || cleanId.includes(p.id.toLowerCase())
  );
  return found ? festiveProductToSharedProduct(found) : undefined;
}

