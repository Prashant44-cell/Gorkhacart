"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { 
  Store, 
  HelpCircle, 
  ChevronDown, 
  Globe, 
  User as UserIcon, 
  LogIn, 
  UserPlus, 
  Package, 
  Truck, 
  CreditCard, 
  RotateCcw, 
  MessageSquare, 
  PhoneCall 
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/language-store";

export function TopUtilityBar() {
  const { user, activeShop, toggleAuthPortal, logout } = useAuthStore();
  const { language, setLanguage, t } = useLanguageStore();

  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const helpRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (helpRef.current && !helpRef.current.contains(event.target as Node)) {
        setIsHelpOpen(false);
      }
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsHelpOpen(false);
        setIsLangOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <>
      <div className="w-full bg-[#F85606] text-white text-[13px] font-medium h-[35px] border-b border-[#e04e05] select-none z-50 relative">
        <div className="container mx-auto px-4 h-full flex items-center justify-between">
          {/* Left Brand Identity Statement */}
          <div className="flex items-center gap-3">
            <span className="font-semibold tracking-wide flex items-center gap-1.5 cursor-default">
              <span className="font-bold text-white">{t("brand.tagline")}</span>
              <span className="hidden sm:inline text-orange-200">|</span>
              <span className="hidden sm:inline text-xs font-medium text-orange-100">
                Online Shopping in Nepal: Best Deals, Prices & Discounts
              </span>
            </span>
          </div>

          {/* Right Navigation Actions */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Direct Order Tracking */}
            <Link
              href="/track-order"
              className="flex items-center gap-1.5 text-white hover:text-orange-100 transition-colors font-medium text-xs"
            >
              <Truck size={14} className="text-orange-200" />
              <span>{t("util.trackOrder")}</span>
            </Link>

            {/* Seller Shop Portal / Add Item */}
            

            {/* Help & Support Dropdown */}
            <div className="relative" ref={helpRef}>
              <button
                onClick={() => setIsHelpOpen((prev) => !prev)}
                className="flex items-center gap-1 text-white hover:text-orange-100 transition-colors font-medium"
                aria-expanded={isHelpOpen}
                aria-haspopup="true"
              >
                <HelpCircle size={14} className="text-orange-200" />
                <span className="hidden sm:inline">{t("util.helpSupport")}</span>
                <span className="sm:hidden">Help</span>
                <ChevronDown size={13} className={`transition-transform duration-200 ${isHelpOpen ? "rotate-180" : ""}`} />
              </button>

              {isHelpOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white text-gray-800 rounded-xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Customer Care & Assistance
                    </p>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/help"
                      onClick={() => setIsHelpOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-sky-50 hover:text-sky-600 transition-colors"
                    >
                      <HelpCircle size={15} className="text-gray-400" />
                      <span>Help Center</span>
                    </Link>
                    <Link
                      href="/track-order"
                      onClick={() => setIsHelpOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-sky-50 hover:text-sky-600 transition-colors"
                    >
                      <Package size={15} className="text-gray-400" />
                      <span>Track Your Order</span>
                    </Link>
                    <Link
                      href="/help#shipping"
                      onClick={() => setIsHelpOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-sky-50 hover:text-sky-600 transition-colors"
                    >
                      <Truck size={15} className="text-gray-400" />
                      <span>Shipping & Delivery in Nepal</span>
                    </Link>
                    <Link
                      href="/help#payment"
                      onClick={() => setIsHelpOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-sky-50 hover:text-sky-600 transition-colors"
                    >
                      <CreditCard size={15} className="text-gray-400" />
                      <span>Payment Help (COD, eSewa, Khalti)</span>
                    </Link>
                    <Link
                      href="/refunds"
                      onClick={() => setIsHelpOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-sky-50 hover:text-sky-600 transition-colors"
                    >
                      <RotateCcw size={15} className="text-gray-400" />
                      <span>Returns & Refunds Policy</span>
                    </Link>
                    <div className="my-1 border-t border-gray-100"></div>
                    <Link
                      href="/help#contact"
                      onClick={() => setIsHelpOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-sky-50 hover:text-sky-600 transition-colors"
                    >
                      <PhoneCall size={15} className="text-gray-400" />
                      <span>Contact Us / Support Helpline</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Authentication Triggers (If not logged in) */}
            {mounted && user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="hover:text-orange-100 transition-colors flex items-center gap-1.5 font-semibold text-white"
                >
                  <UserIcon size={13} className="text-orange-200" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleAuthPortal(true)}
                  className="hover:text-orange-100 transition-colors flex items-center gap-1 font-semibold text-white"
                >
                  <LogIn size={13} className="text-orange-200" />
                  <span>{t("util.login")}</span>
                </button>
                <span className="text-orange-200">|</span>
                <Link
                  href="/signup"
                  className="hover:text-orange-100 transition-colors flex items-center gap-1 font-semibold text-white"
                >
                  <UserPlus size={13} className="text-orange-200" />
                  <span>{t("util.signup")}</span>
                </Link>
              </div>
            )}

            {/* Language Selector */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setIsLangOpen((prev) => !prev)}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-white/10 transition-colors text-white font-bold"
                aria-label="Select Language"
              >
                <Globe size={13} className="text-orange-200" />
                <span className="uppercase font-bold">{mounted ? (language === "en" ? "EN" : "नेपाली") : "EN"}</span>
                <ChevronDown size={11} />
              </button>

              {isLangOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-32 bg-white text-gray-800 rounded-lg shadow-lg border border-gray-100 py-1 z-50">
                  <button
                    onClick={() => {
                      setLanguage("en");
                      setIsLangOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-sky-50 transition-colors ${
                      language === "en" ? "text-sky-600 font-bold bg-sky-50/70" : "text-gray-700"
                    }`}
                  >
                    <span>English</span>
                    {language === "en" && <span className="text-[10px] text-sky-600 font-black">✓</span>}
                  </button>
                  <button
                    onClick={() => {
                      setLanguage("ne");
                      setIsLangOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-sky-50 transition-colors ${
                      language === "ne" ? "text-sky-600 font-bold bg-sky-50/70" : "text-gray-700"
                    }`}
                  >
                    <span>नेपाली (Nepali)</span>
                    {language === "ne" && <span className="text-[10px] text-sky-600 font-black">✓</span>}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
