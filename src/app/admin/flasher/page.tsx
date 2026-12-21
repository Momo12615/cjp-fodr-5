import type { Metadata } from "next";
import { connection } from "next/server";
import QRCode from "qrcode";
import { ExternalLink } from "lucide-react";

import { EditeurAffiche } from "@/components/affiche/EditeurAffiche";
import { estModeleAffiche, evenementAffiche, messageAffiche, MODELES_AFFICHE, ROLES_AFFICHE } from "@/lib/affiche";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { etatLien } from "@/lib/liens";
import { origineSite } from "@/lib/origine";
import { partenairesPublics } from "@/lib/partenaires";
import { EVENEMENT } from "@/lib/site";

import { CarteLienFlasher, FormulaireLienFlasher, type LienFlasherAdmin } from "./Composants";

export const metadata: Metadata = { title: "Flasher" };
export const instant = false;

async function heureRequete(): Promise<number> {
  await connection();
  return Date.now();
}

async function chargerLiens(origine: string, maintenant: number): Promise<LienFlasherAdmin[]> {
  const liens = await prisma.lienFlasher.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, code: true, libelle: true, role: true, modele: true, actif: true, expireLe: true, visites: true, telechargements: true },
  });
  const periode = formaterPeriode(new Date(`${EVENEMENT.debut}T00:00:00Z`), new Date(`${EVENEMENT.fin}T00:00:00Z`));
  const evenement = { code: EVENEMENT.code, periode, lieu: EVENEMENT.lieu };
  return Promise.all(
    liens.map(async (l) => {
      const url = `${origine}/affiche/${l.code}`;
      return {
        id: l.id,
        libelle: l.libelle,
        url,
        role: l.role ? ROLES_AFFICHE[l.role].famille : null,
        modele: l.modele && estModeleAffiche(l.modele) ? MODELES_AFFICHE[l.modele].nom : null,
        etat: etatLien(l, maintenant),
        expire: l.expireLe ? l.expireLe.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null,
        visites: l.visites,
        telechargements: l.telechargements,
        message: messageAffiche(url, evenement),
        qrSvg: await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
      };
    }),
  );
}

export default async function PageFlasher({ searchParams }: PageProps<"/admin/flasher">) {
  await exigerAdmin();
  const p = await searchParams;
  const [origine, maintenant] = await Promise.all([origineSite(), heureRequete()]);
  const [liens, partenaires] = await Promise.all([chargerLiens(origine, maintenant), partenairesPublics()]);
  const urlGenerale = `${origine}/affiche`;
  const totalTelechargements = liens.reduce((s, l) => s + l.telechargements, 0);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-black">Liens « J&apos;y serai ! »</h2>
            <p className="text-sm text-black/55">
              Chacun crée son affiche (format story, 3 modèles) avec sa photo, son nom et sa profession. Les logos
              des partenaires visibles sont ajoutés automatiquement.
              {liens.length > 0 && (
                <>
                  {" "}
                  <span className="font-bold text-black">{totalTelechargements}</span> affiche{totalTelechargements > 1 ? "s" : ""}{" "}
                  téléchargée{totalTelechargements > 1 ? "s" : ""} par les liens.
                </>
              )}
            </p>
          </div>
          <a href="/affiche" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline">
            <ExternalLink size={14} /> Ouvrir la page publique
          </a>
        </div>

        <FormulaireLienFlasher lienCree={p.lienCree === "1"} />

        {liens.length === 0 ? (
          <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-black/45">
            Aucun lien pour l&apos;instant. La page reste aussi accessible sans lien : <code className="text-[12px]">{urlGenerale}</code>
          </p>
        ) : (
          <ul className="grid gap-3 xl:grid-cols-2">
            {liens.map((l) => (
              <CarteLienFlasher key={l.id} l={l} />
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm md:p-8">
        <h2 className="text-lg font-extrabold text-black">Créer une affiche</h2>
        <p className="mb-6 text-sm text-black/55">
          Aperçu identique à la page publique, pour vérifier le rendu ou préparer les affiches des intervenants. Rien n&apos;est
          compté ni enregistré.
        </p>
        <EditeurAffiche
          evenement={evenementAffiche()}
          partenaires={partenaires.map((x) => ({ nom: x.nom, logo: x.logo, largeur: x.largeur, hauteur: x.hauteur }))}
          panels={EVENEMENT.panels}
          roleImpose={null}
        />
      </section>
    </div>
  );
}
