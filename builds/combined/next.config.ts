import type { NextConfig } from "next";

// Baseline defense-in-depth security headers (REQ-C09, Constitution V).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy-Report-Only",
    value: "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' https://ai-gateway.vercel.sh",
  },
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/analysis": ["./.v0-cms/analysis-papers/*.md"] },
  ...(process.env.NODE_ENV === "development" && process.env.SI_HOME_PREVIEW === "1"
    ? { distDir: ".next-si-home" }
    : {}),
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
