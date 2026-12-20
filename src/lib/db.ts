import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client";

/*
 * Node essaie IPv6 et IPv4 en parallèle en ne laissant que 250 ms à chaque
 * tentative. Sur un réseau sans IPv6 fonctionnel et avec ~700 ms de latence vers
 * Neon (Francfort), toutes les tentatives échouent (ETIMEDOUT). On allonge ce délai.
 */
setDefaultAutoSelectFamilyAttemptTimeout(2500);

function creerClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL est absente : renseignez-la dans le fichier .env");
  }
  const adapter = new PrismaPg({
    connectionString,
    // Laisse le temps à Neon de sortir de veille
    connectionTimeoutMillis: 20_000,
    max: 5,
  });
  return new PrismaClient({ adapter });
}

// En développement, le rechargement à chaud recrée les modules : on garde un
// seul client pour ne pas multiplier les connexions.
const global = globalThis as unknown as { prismaCjp?: PrismaClient };

export const prisma = global.prismaCjp ?? creerClient();

if (process.env.NODE_ENV !== "production") global.prismaCjp = prisma;
