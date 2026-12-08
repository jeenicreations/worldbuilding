import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mupdf"],
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/**": ["./.vault-data/**"],
    "/vault/**": ["./.vault-data/**"],
    "/gallery/**": ["./.vault-data/**"],
    "/pdfs/**": ["./.vault-data/**"],
    "/admin/**": ["./.vault-data/**"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
