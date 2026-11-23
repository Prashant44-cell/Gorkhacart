import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Language = "en" | "ne";

export interface LanguageState {
  language: Language;
  hasHydrated: boolean;
  setLanguage: (lang: Language) => void;
  setHasHydrated: (state: boolean) => void;
  t: (key: string) => string;
}

export const translations: Record<Language, Record<string, string>> = {
  en: {
    "brand.tagline": "Made in Nepal 🇳🇵",
    "util.webPlatform": "Web Marketplace",
    "util.becomeSeller": "Become a Seller",
    "util.helpSupport": "Help & Support",
    "util.trackOrder": "Track Order",
    "util.login": "Login",
    "util.signup": "Sign Up",
    "util.customerCare": "Customer Care",
    "search.placeholder": "Search products, brands and more...",
    "search.button": "Search",
    "nav.allCategories": "All Categories",
    "cart.title": "Shopping Cart",
    "cart.checkout": "Proceed to Checkout",
    "cart.empty": "Your cart is currently empty",
    "account.myAccount": "Manage My Account",
    "account.orders": "My Orders",
    "account.wishlist": "My Wishlist & Followed Stores",
    "account.reviews": "My Reviews",
    "account.returns": "My Returns & Cancellations",
    "account.logout": "Logout",
    "hero.badge": "Nepal's Trusted E-Commerce Marketplace",
    "deals.flashSale": "Flash Sale & Daily Deals",
    "deals.viewAll": "View All Deals",
    "nepal.madeInNepal": "Proudly Made in Nepal 🇳🇵",
    "footer.statement": "Gorkhacart — Made in Nepal, built for convenient online shopping."
  },
  ne: {
    "brand.tagline": "नेपालमा निर्मित 🇳🇵",
    "util.webPlatform": "वेब बजार",
    "util.becomeSeller": "विक्रेता बन्नुहोस्",
    "util.helpSupport": "सहायता र समर्थन",
    "util.trackOrder": "अर्डर ट्र्याक गर्नुहोस्",
    "util.login": "लगइन",
    "util.signup": "साइन अप",
    "util.customerCare": "ग्राहक सेवा",
    "search.placeholder": "सामान, ब्रान्ड वा श्रेणी खोज्नुहोस्...",
    "search.button": "खोज्नुहोस्",
    "nav.allCategories": "सबै श्रेणीहरू",
    "cart.title": "किनमेल कार्ट",
    "cart.checkout": "चेकआउट गर्नुहोस्",
    "cart.empty": "तपाईंको कार्ट हाल खाली छ",
    "account.myAccount": "मेरो खाता व्यवस्थापन",
    "account.orders": "मेरा अर्डरहरू",
    "account.wishlist": "मेरो इच्छासूची र पसलहरू",
    "account.reviews": "मेरा समीक्षाहरू",
    "account.returns": "फिर्ता र रद्द गरिएका",
    "account.logout": "लगआउट",
    "hero.badge": "नेपालको भरपर्दो अनलाइन बजार",
    "deals.flashSale": "फ्ल्यास सेल र विशेष छुट",
    "deals.viewAll": "सबै अफरहरू हेर्नुहोस्",
    "nepal.madeInNepal": "नेपाली उत्पादनहरू 🇳🇵",
    "footer.statement": "गोर्खाकार्ट — नेपालमै बनेको, सहज र भरपर्दो अनलाइन किनमेल।"
  }
};

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: "en",
      hasHydrated: false,
      setLanguage: (lang) => set({ language: lang, hasHydrated: true }),
      setHasHydrated: (state) => set({ hasHydrated: state }),
      t: (key: string) => {
        // Safe fallback: during SSR / pre-hydration, guarantee 'en' to match server HTML
        const isClient = typeof window !== "undefined";
        const lang = isClient && get().hasHydrated ? get().language : "en";
        return translations[lang]?.[key] || translations["en"]?.[key] || key;
      },
    }),
    {
      name: "gorkhakart-language",
      partialize: (state) => ({ language: state.language }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
