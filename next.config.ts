import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Le modèle PDF et les polices sont lus sur le disque à l'exécution :
  // on les inclut explicitement dans le déploiement des routes serveur.
  outputFileTracingIncludes: {
    "/api/**": ["./assets/**/*"],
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
