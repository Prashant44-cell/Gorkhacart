"use client";

import { X, Smartphone, QrCode, Sparkles, CheckCircle2 } from "lucide-react";
import Image from "next/image";

interface AppDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AppDownloadModal({ isOpen, onClose }: AppDownloadModalProps) {
  return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="bg-surface-elevated rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-border-default relative animate-in fade-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-modal-title"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-surface-secondary hover:bg-surface-primary text-text-secondary border border-border-default flex items-center justify-center transition-colors"
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        {/* Header Banner */}
        <div className="bg-gradient-to-r from-sky-500 to-sky-400 text-white p-6 relative overflow-hidden">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md mb-2">
              <Sparkles size={12} />
              Gorkhacart Mobile App
            </span>
            <h2 id="app-modal-title" className="text-2xl font-bold tracking-tight">
              Save More on Gorkhacart App
            </h2>
            <p className="text-white/90 text-sm mt-1">
              Get an instant <span className="font-bold underline decoration-yellow-300">Rs. 250 Voucher</span> on your first order!
            </p>
          </div>
          {/* Decorative Pattern */}
          <div className="absolute -right-6 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6 bg-surface-info-soft p-4 rounded-xl border border-border-default">
            {/* Visual QR Code Generator Simulation */}
            <div className="w-36 h-36 bg-surface-primary p-2.5 rounded-xl border border-border-default shadow-sm flex flex-col items-center justify-center shrink-0">
              <div className="w-full h-full bg-gradient-to-br from-gray-900 to-gray-800 rounded-lg p-2 flex flex-col items-center justify-between text-white text-center">
                <QrCode size={64} className="text-text-info" />
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                  Scan to Install
                </span>
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <h3 className="font-bold text-text-primary text-base">
                Scan with your Phone Camera
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Scan the QR code to instantly download the official Gorkhacart App on Android or iOS.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 justify-center sm:justify-start">
                <span className="px-2 py-1 bg-surface-primary border border-border-default rounded text-[11px] font-medium text-text-primary flex items-center gap-1 shadow-2xs">
                  <Smartphone size={12} className="text-text-info" /> Android & iOS
                </span>
                <span className="px-2 py-1 bg-surface-primary border border-border-default rounded text-[11px] font-medium text-text-primary shadow-2xs">
                  🇳🇵 100% Nepali
                </span>
              </div>
            </div>
          </div>

          {/* Exclusive App Benefits */}
          <div>
            <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider mb-3">
              Why Shop on the Gorkhacart App?
            </h4>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-text-success shrink-0" />
                <span>Exclusive App-only flash discount vouchers & promo coins</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-text-success shrink-0" />
                <span>Live GPS order tracking from warehouse to your doorstep</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-text-success shrink-0" />
                <span>One-tap instant checkout with eSewa, Khalti, & Cash on Delivery</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-text-success shrink-0" />
                <span>Instant notifications for price drops on your saved wishlist</span>
              </li>
            </ul>
          </div>

          {/* Store Download Links */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <a
              href="https://play.google.com/store"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-surface-secondary hover:bg-surface-primary border border-border-default text-text-primary text-xs font-semibold transition-all shadow-sm"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M3.609 1.814L13.793 12 3.61 22.186a2.38 2.38 0 01-.61-.955V2.77c.15-.373.364-.703.61-.956zm11.242 11.244l2.585-2.586-12.827-7.4a2.382 2.382 0 00-.773-.314l11.015 10.3zm0 1.884L3.837 25.26c.264-.06.529-.168.772-.314l12.828-7.404-2.586-2.6zm1.46-1.46l3.528-2.036c1.173-.677 1.173-1.782 0-2.46l-3.528-2.037-1.764 1.764 1.764 1.769z"/>
              </svg>
              <span>Google Play</span>
            </a>
            <a
              href="https://www.apple.com/app-store/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-surface-secondary hover:bg-surface-primary border border-border-default text-text-primary text-xs font-semibold transition-all shadow-sm"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.93-2.85-.9.04-2 .6-2.65 1.36-.58.68-1.09 1.76-.95 2.8.99.08 2.05-.53 2.67-1.31"/>
              </svg>
              <span>App Store</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
