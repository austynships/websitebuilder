import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Creating a site copies these template photos into its storage (lib/templates/materialize.ts).
  outputFileTracingIncludes: {
    "/dashboard": ["./public/template-assets/**/*"],
    "/dashboard/**": ["./public/template-assets/**/*"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
