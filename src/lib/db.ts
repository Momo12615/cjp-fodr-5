import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client";
import { estErreurConnexion } from "./erreurs-db";

/*
 * Node essaie IPv6 et IPv4 en parallèle en ne laissant que 250 ms à chaque
 * tentative. Sur un réseau sans IPv6 fonctionnel et avec ~700 ms de latence vers
 * Neon (Francfort), toutes les tentatives échouent (ETIMEDOUT). On allonge ce délai.
 */
setDefaultAutoSelectFamilyAttemptTimeout(2500);

/** Lectures : sans effet de bord, on peut les rejouer si la connexion a lâché. */
const LECTURES = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

function creerClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL est absente : renseignez-la dans le fichier .env");
  }
  const adapter = new PrismaPg({
    connectionString,
    // Laisse le temps à Neon de sortir de veille
    connectionTimeoutMillis: 20_000,
    // Neon coupe les connexions inactives quand il se met en veille (après ~5 min) :
    // on les ferme nous-mêmes avant, pour ne jamais réutiliser une connexion morte.
    idleTimeoutMillis: 30_000,
    keepAlive: true,
    max: 5,
  });

  return new PrismaClient({ adapter }).$extends({
    name: "reprise-connexion",
    query: {
      async $allOperations({ operation, args, query }) {
        if (!LECTURES.has(operation)) return query(args);
        for (let essai = 1; ; essai++) {
          try {
            return await query(args);
          } catch (e) {
            if (essai >= 3 || !estErreurConnexion(e)) throw e;
            await attendre(300 * essai);
          }
        }
      },
    },
  });
}

type Client = ReturnType<typeof creerClient>;

// En développement, le rechargement à chaud recrée les modules : on garde un
// seul client pour ne pas multiplier les connexions.
const global = globalThis as unknown as { prismaCjpV2?: Client };

export const prisma: Client = global.prismaCjpV2 ?? creerClient();

if (process.env.NODE_ENV !== "production") global.prismaCjpV2 = prisma;
