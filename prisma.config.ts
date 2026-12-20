import "dotenv/config";
import { defineConfig, env } from "prisma/config";

/**
 * Ajoute connect_timeout à l'adresse : le délai par défaut de Prisma (5 s) est
 * trop court quand la base Neon sort de veille et que le réseau local n'a pas
 * d'IPv6 fonctionnel (le moteur essaie d'abord l'IPv6, puis l'IPv4).
 */
function avecDelai(url: string, secondes = 30): string {
  const u = new URL(url);
  if (!u.searchParams.has("connect_timeout")) u.searchParams.set("connect_timeout", String(secondes));
  return u.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // Les migrations passent par la connexion DIRECTE (sans pooler) ;
  // l'application utilise DATABASE_URL (avec pooler), voir src/lib/db.ts.
  datasource: {
    url: avecDelai(env("DIRECT_URL")),
  },
});
