import { describe, it, expect, beforeEach } from "vitest";
import { useLanguageStore } from "../language-store";

describe("Language Store SSR / Hydration Parity", () => {
  beforeEach(() => {
    useLanguageStore.setState({
      language: "en",
      hasHydrated: false,
    });
  });

  it("falls back to English translations during SSR / pre-hydration when hasHydrated is false", () => {
    // Simulate pre-hydration state with language set to Nepali in persisted storage
    useLanguageStore.setState({
      language: "ne",
      hasHydrated: false,
    });

    // Even though state.language is "ne", pre-hydration t() must guarantee English parity
    expect(useLanguageStore.getState().t("brand.tagline")).toBe("Made in Nepal 🇳🇵");
    expect(useLanguageStore.getState().t("footer.statement")).toBe(
      "Gorkhacart — Made in Nepal, built for convenient online shopping."
    );
  });

  it("returns Nepali translations once hasHydrated is true", () => {
    useLanguageStore.setState({
      language: "ne",
      hasHydrated: true,
    });

    expect(useLanguageStore.getState().t("brand.tagline")).toBe("नेपालमा निर्मित 🇳🇵");
    expect(useLanguageStore.getState().t("footer.statement")).toBe(
      "गोर्खाकार्ट — नेपालमै बनेको, सहज र भरपर्दो अनलाइन किनमेल।"
    );
  });

  it("marks hasHydrated as true when setLanguage is explicitly invoked", () => {
    useLanguageStore.getState().setLanguage("ne");

    expect(useLanguageStore.getState().language).toBe("ne");
    expect(useLanguageStore.getState().hasHydrated).toBe(true);
    expect(useLanguageStore.getState().t("brand.tagline")).toBe("नेपालमा निर्मित 🇳🇵");
  });

  it("gracefully falls back to key if translation key does not exist", () => {
    useLanguageStore.setState({ hasHydrated: true, language: "en" });
    expect(useLanguageStore.getState().t("nonexistent.key")).toBe("nonexistent.key");
  });
});
