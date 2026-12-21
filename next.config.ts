import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Le modèle PDF et les polices sont lus sur le disque à l'exécution :
  // on les inclut explicitement dans le déploiement des routes serveur.
  outputFileTracingIncludes: {
    "/api/**": ["./assets/modele/**/*", "./assets/fonts/**/*"],
    "/admin/**": ["./assets/modele/**/*", "./assets/fonts/**/*"],
  },
  partialPrefetching: true,
  experimental: {
    // Logos des partenaires (1 Mo au plus) envoyés par une action serveur : limite par défaut 1 Mo.
    serverActions: { bodySizeLimit: "2mb" },
  },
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
