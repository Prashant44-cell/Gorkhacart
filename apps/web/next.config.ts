import type { NextConfig } from "next";

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""};
  style-src 'self' 'unsafe-inline';
  img-src 'self' blob: data: https:;
  font-src 'self' data: https:;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
`.replace(/\s{2,}/g, " ").trim();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingExcludes: { "/*": ["**/.env", "**/.env.*", "**/.gorkhakart_data/**", "**/.git/**", "**/*.pem", "**/*.key"] },
  productionBrowserSourceMaps: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 95],
    minimumCacheTTL: 604800,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/returns", destination: "/refunds", permanent: true },
      { source: "/return-policy", destination: "/refunds", permanent: true },
      { source: "/contact", destination: "/help#contact", permanent: false },
      { source: "/contact-us", destination: "/help#contact", permanent: false },
      { source: "/faq", destination: "/help", permanent: true },
      { source: "/faqs", destination: "/help", permanent: true },
      { source: "/shipping", destination: "/help#shipping", permanent: false },
      { source: "/delivery", destination: "/help#shipping", permanent: false },
      { source: "/payment", destination: "/help#payment", permanent: false },
      { source: "/payments", destination: "/help#payment", permanent: false },
      { source: "/products", destination: "/catalog", permanent: true },
      { source: "/products/:id", destination: "/catalog/:id", permanent: true },
      { source: "/product/:id", destination: "/catalog/:id", permanent: true },
      { source: "/category/:slug", destination: "/catalog?category=:slug", permanent: true },
      { source: "/categories", destination: "/catalog", permanent: true },
      { source: "/orders/track", destination: "/track-order", permanent: true },
      { source: "/order-tracking", destination: "/track-order", permanent: true },
      { source: "/search", destination: "/catalog", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspHeader,
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
