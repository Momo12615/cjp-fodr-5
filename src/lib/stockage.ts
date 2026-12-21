import "server-only";

import { createHash } from "node:crypto";

/**
 * Stockage de fichiers dans Backblaze B2 (API native, bucket privé).
 *
 * Variables : BACKBLAZE_keyID, BACKBLAZE_applicationKey, BACKBLAZE_BUCKET_ID, BACKBLAZE_BUCKET_NAME.
 * La clé n'a besoin que de lire, écrire et supprimer des fichiers dans ce bucket : créez-la
 * limitée à ce bucket (« Read and Write »).
 */

type Session = { apiUrl: string; downloadUrl: string; jeton: string; expire: number };

let session: Session | null = null;

function config() {
  const keyId = process.env.BACKBLAZE_keyID;
  const cle = process.env.BACKBLAZE_applicationKey;
  const bucketId = process.env.BACKBLAZE_BUCKET_ID;
  const bucketNom = process.env.BACKBLAZE_BUCKET_NAME;
  if (!keyId || !cle || !bucketId || !bucketNom) {
    throw new Error("Stockage non configuré : variables BACKBLAZE_* manquantes.");
  }
  return { keyId, cle, bucketId, bucketNom };
}

export class ErreurStockage extends Error {}

async function ouvrirSession(forcer = false): Promise<Session> {
  if (!forcer && session && session.expire > Date.now()) return session;
  const { keyId, cle } = config();
  const r = await fetch("https://api.backblazeb2.com/b2api/v3/b2_authorize_account", {
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${cle}`).toString("base64")}` },
    cache: "no-store",
  });
  if (!r.ok) throw new ErreurStockage(`Authentification Backblaze refusée (${r.status}).`);
  const d = (await r.json()) as {
    authorizationToken: string;
    apiInfo: { storageApi: { apiUrl: string; downloadUrl: string } };
  };
  session = {
    apiUrl: d.apiInfo.storageApi.apiUrl,
    downloadUrl: d.apiInfo.storageApi.downloadUrl,
    jeton: d.authorizationToken,
    expire: Date.now() + 20 * 3600_000, // le jeton vaut 24 h
  };
  return session;
}

/** Appel JSON de l'API B2, avec une nouvelle session si le jeton a expiré. */
async function appeler<T>(operation: string, corps: unknown): Promise<T> {
  for (let essai = 0; essai < 2; essai++) {
    const s = await ouvrirSession(essai > 0);
    const r = await fetch(`${s.apiUrl}/b2api/v3/${operation}`, {
      method: "POST",
      headers: { Authorization: s.jeton, "Content-Type": "application/json" },
      body: JSON.stringify(corps),
      cache: "no-store",
    });
    if (r.status === 401 && essai === 0) continue;
    if (!r.ok) throw new ErreurStockage(`Backblaze ${operation} : ${r.status}.`);
    return (await r.json()) as T;
  }
  throw new ErreurStockage(`Backblaze ${operation} : authentification impossible.`);
}

/** B2 attend des noms encodés en URL, « / » compris tel quel. */
function encoderNom(nom: string): string {
  return nom.split("/").map(encodeURIComponent).join("/");
}

/** Dépose un fichier ; renvoie son identifiant de version (pour le supprimer plus tard). */
export async function deposer(nom: string, octets: Uint8Array, type: string): Promise<string> {
  const { bucketId } = config();
  const sha1 = createHash("sha1").update(octets).digest("hex");
  for (let essai = 0; essai < 3; essai++) {
    const url = await appeler<{ uploadUrl: string; authorizationToken: string }>("b2_get_upload_url", { bucketId });
    const r = await fetch(url.uploadUrl, {
      method: "POST",
      headers: {
        Authorization: url.authorizationToken,
        "X-Bz-File-Name": encoderNom(nom),
        "Content-Type": type,
        "X-Bz-Content-Sha1": sha1,
      },
      body: Buffer.from(octets),
      cache: "no-store",
    });
    if (r.ok) return ((await r.json()) as { fileId: string }).fileId;
    // 401 / 503 : adresse d'envoi périmée ou occupée, on en redemande une (recommandation B2).
    if (r.status !== 401 && r.status !== 503 && r.status !== 408) {
      throw new ErreurStockage(`Envoi vers Backblaze refusé (${r.status}).`);
    }
  }
  throw new ErreurStockage("Envoi vers Backblaze impossible, réessayez.");
}

/** Lit un fichier ; null s'il n'existe pas. */
export async function lire(nom: string): Promise<{ octets: Uint8Array; type: string } | null> {
  const { bucketNom } = config();
  for (let essai = 0; essai < 2; essai++) {
    const s = await ouvrirSession(essai > 0);
    const r = await fetch(`${s.downloadUrl}/file/${encodeURIComponent(bucketNom)}/${encoderNom(nom)}`, {
      headers: { Authorization: s.jeton },
      cache: "no-store",
    });
    if (r.status === 401 && essai === 0) continue;
    if (r.status === 404) return null;
    if (!r.ok) throw new ErreurStockage(`Lecture Backblaze : ${r.status}.`);
    return { octets: new Uint8Array(await r.arrayBuffer()), type: r.headers.get("content-type") ?? "application/octet-stream" };
  }
  return null;
}

/** Supprime une version de fichier (sans erreur si elle n'existe plus). */
export async function supprimer(nom: string, fichierId: string): Promise<void> {
  try {
    await appeler("b2_delete_file_version", { fileName: nom, fileId: fichierId });
  } catch (e) {
    if (e instanceof ErreurStockage && /: 400\./.test(e.message)) return; // déjà supprimé
    throw e;
  }
}
