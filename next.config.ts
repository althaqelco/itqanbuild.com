import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // MUST stay true. Firebase App Hosting runs its own Next.js adapter entrypoint
  // and ignores a custom server (server.mjs / npm start), and the envoy edge adds
  // no compression of its own — so this flag is the ONLY thing compressing the
  // site. Setting it false shipped 252 KB uncompressed pages until reverted.
  // (Brotli would need an edge/CDN that App Hosting doesn't expose.)
  compress: true,

  // ═══ Performance Optimizations ═══
  // NOTE: experimental.optimizeCss removed — it's a no-op on the App Router
  // (critters only runs through the Pages Router post-process path) and its
  // dependency isn't installed, so the flag was misleading dead config.
  experimental: {
    scrollRestoration: true,
  },

  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000,
    remotePatterns: [],
    qualities: [60, 75], // 60 for heavy LCP heroes, 75 default
  },

  // Markdown twins: /blog/<slug>.md → the static route handler that renders the
  // article as clean markdown for AI agents (see src/app/blog-md/[slug]/route.ts).
  // App Router can't express a ".md" suffix on a dynamic segment, hence the rewrite.
  async rewrites() {
    return [
      { source: "/blog/:slug([a-z0-9-]+)\\.md", destination: "/blog-md/:slug" },
    ];
  },

  async headers() {
    // CSP shipped Report-Only first so it can NEVER break Partytown/GA/Maps in prod.
    // Review violation reports in the browser console / a report endpoint, then promote
    // to an enforcing `Content-Security-Policy` once validated.
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      "frame-src 'self' https://www.google.com https://wa.me",
      "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com",
      "worker-src 'self' blob:",
      "base-uri 'self'",
      "form-action 'self' https://wa.me",
      "frame-ancestors 'self'",
      "upgrade-insecure-requests",
    ].join("; ");

    return [
      {
        source: "/images/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        // Root-level brand asset (header + footer + schema logo) — cache it long.
        source: "/logo.png",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // HSTS without `preload` (apex only) — safe while www.itqanbuild.com DNS is
          // not yet configured; add `; preload` after the www→apex redirect + cert exist.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Content-Security-Policy-Report-Only", value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;
