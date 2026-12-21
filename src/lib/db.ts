import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "../generated/prisma/client";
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

/**
 * Empreinte du schéma (modèles et colonnes du client généré). Elle change à chaque
 * `prisma generate` après une migration.
 */
const EMPREINTE_SCHEMA = JSON.stringify(
  Object.entries(Prisma)
    .filter(([cle]) => cle === "ModelName" || cle.endsWith("ScalarFieldEnum"))
    .sort(([a], [b]) => a.localeCompare(b)),
);

// En développement, le rechargement à chaud recrée les modules : on garde un
// seul client pour ne pas multiplier les connexions. Mais un client créé avant une
// migration ne connaît pas les nouvelles colonnes : on le remplace si le schéma a changé.
const global = globalThis as unknown as { prismaCjpPartage?: { client?: Client; empreinte?: string } };

function clientPartage(): Client {
  const enCache = global.prismaCjpPartage;
  if (enCache?.client && enCache.empreinte === EMPREINTE_SCHEMA) return enCache.client;
  enCache?.client?.$disconnect().catch(() => undefined);
  const client = creerClient();
  global.prismaCjpPartage = { client, empreinte: EMPREINTE_SCHEMA };
  return client;
}

export const prisma: Client = process.env.NODE_ENV === "production" ? creerClient() : clientPartage();
