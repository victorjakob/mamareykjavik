/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ensure clean builds - Vercel handles this automatically, but this is a safety measure
  cleanDistDir: true,

  // Development only: lets a phone or tablet on the same network open the
  // dev server by the Mac's address (http://172.20.10.4:3001 and the like).
  // Without it Next blocks its own dev scripts for that address, the page
  // arrives as HTML that never starts up, and anything that animates in stays
  // invisible. Every private range, because the Mac's address moves with the
  // network it is on. No effect on the deployed site.
  allowedDevOrigins: ["192.168.*.*", "172.*.*.*", "10.*.*.*"],

  // Strip console.* calls from production bundles to keep the client bundle
  // lean and avoid leaking internals via DevTools. We keep console.error so
  // real errors still surface in Vercel logs (and any Sentry-style pipe).
  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },

  images: {
    dangerouslyAllowSVG: true,
    qualities: [70, 75, 80, 85, 100],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.graphassets.com",
      },
      {
        protocol: "https",
        hostname: "cmqoetecaasivfzxgnxe.supabase.co",
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },

  experimental: {
    serverActions: {
      allowedOrigins: [
        "test.borgun.is", // SaltPay payment gateway
        "mama.is",
        "localhost:3000",
      ],
    },
  },

  async headers() {
    // Site-wide security headers. Applied via `source: "/:path*"` so they
    // cover every page and API route. The CORS block for /tours/success
    // stays in place afterwards (more specific source wins).
    const securityHeaders = [
      {
        // HSTS — force HTTPS for 2 years, include subdomains, and eligible
        // for the HSTS preload list (hstspreload.org).
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
      {
        // Prevent MIME-type sniffing. Browsers must respect our Content-Type.
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        // Only allow embedding from our own origin — protects against
        // clickjacking on payment / auth pages.
        key: "X-Frame-Options",
        value: "SAMEORIGIN",
      },
      {
        // Send the origin to cross-origin links but never the full path,
        // and drop the referrer entirely on HTTPS → HTTP downgrades.
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      {
        // Deny powerful browser APIs by default. Geolocation is allowed
        // on the same origin (for future "find us" features). Extend as
        // needed — payment=() would break Apple Pay, for example.
        key: "Permissions-Policy",
        value:
          "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
      },
      {
        // Cross-origin isolation — safe default that does not break
        // Supabase, Resend, Google OAuth, or Cloudinary.
        key: "Cross-Origin-Opener-Policy",
        value: "same-origin-allow-popups",
      },
    ];

    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/tours/success",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PUT, DELETE, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization",
          },
        ],
      },
    ];
  },

  // Legacy policy URLs → consolidated /policies tree.
  // Config-level 301s (permanent) so search engines transfer link equity;
  // these supersede the in-app redirect() stubs, which only emit 307s.
  async redirects() {
    return [
      // Legacy static-site URLs (".../index.html") still crawled by Google
      // from old links — Search Console showed /events/index.html etc. as
      // soft-404s. Map them onto the real routes.
      { source: "/:path*/index.html", destination: "/:path*", permanent: true },
      { source: "/privacy", destination: "/policies/privacy", permanent: true },
      { source: "/terms", destination: "/policies/terms", permanent: true },
      { source: "/store-policy", destination: "/policies/store", permanent: true },
      { source: "/is/privacy", destination: "/is/policies/privacy", permanent: true },
      { source: "/is/terms", destination: "/is/policies/terms", permanent: true },
      { source: "/is/store-policy", destination: "/is/policies/store", permanent: true },
      // Breakfast ended 15 Nov 2026; keep old URLs working for search and links.
      { source: "/breakfast", destination: "/restaurant", permanent: true },
      { source: "/is/breakfast", destination: "/is/restaurant", permanent: true },
    ];
  },

  //TODO: Look into configuring redirects for domains
  // (e.g. whitelotus.is → /events; needs domain-level config on Vercel.)
};

export default nextConfig;
