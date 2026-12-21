import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { BadgeCheck, CircleX, Download } from "lucide-react";

import { BarreNavigation } from "@/components/public/BarreNavigation";
import { PiedDePage } from "@/components/public/PiedDePage";
import { trouverCertificat } from "@/lib/certificats";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { lireCode } from "@/lib/recherche";
import { lireReglages } from "@/lib/reglages";

export const metadata: Metadata = { title: "Vérification d’un certificat", robots: { index: false, follow: false } };
export const instant = false;

/** Page ouverte en scannant le QR code d'un certificat. */
export default async function Verifier({ params }: PageProps<"/verifier/[code]">) {
  const code = lireCode((await params).code);
  const [c, reglages] = await Promise.all([code ? trouverCertificat(code) : null, lireReglages()]);
  const valide = !!c && !c.revoque;

  // Compteur de vérifications, après l'envoi de la réponse (ne ralentit pas la page).
  if (valide) {
    after(() =>
      prisma.certificat.update({ where: { code: c.code }, data: { verifications: { increment: 1 } } }).catch(() => undefined),
    );
  }

  return (
    <>
      <BarreNavigation />
      <main className="circuit-bg flex flex-1 items-center justify-center px-4 pb-16 pt-[120px]">
        <div className="relative z-[2] w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm md:p-10">
          {valide ? (
            <>
              <BadgeCheck className="mx-auto text-green-600" size={56} strokeWidth={1.6} />
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.3em] text-green-700">Certificat authentique</p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-black">{c.nomAffiche}</h1>
              <p className="mt-4 text-sm text-black/60">a suivi et complété avec succès la formation</p>
              <p className="mt-1 text-lg font-bold italic text-black">« {c.inscription.formation.titre} »</p>
              <p className="mt-3 text-sm text-black/60">
                {formaterPeriode(c.inscription.formation.dateDebut, c.inscription.formation.dateFin)}
                {c.inscription.formation.evenement && ` · ${c.inscription.formation.evenement}`}
              </p>
              <p className="mt-6 inline-block rounded-full bg-gray-100 px-4 py-1.5 font-mono text-xs font-bold tracking-widest text-gray-600">
                {c.code}
              </p>
              {reglages.telechargementsOuverts && (
                <div className="mt-8">
                  <a href={`/api/certificats/${c.code}`} className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3 text-[12px] font-black uppercase tracking-[0.2em]">
                    <Download size={16} /> Télécharger
                  </a>
                </div>
              )}
            </>
          ) : (
            <>
              <CircleX className="mx-auto text-red-500" size={56} strokeWidth={1.6} />
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.3em] text-red-600">
                {c?.revoque ? "Certificat révoqué" : "Certificat introuvable"}
              </p>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-black">
                {c?.revoque ? "Ce certificat a été annulé par le CJP." : "Aucun certificat ne correspond à ce code."}
              </h1>
              <p className="mt-4 text-sm text-black/60">Vérifiez le code imprimé sous le QR code, ou contactez le CJP.</p>
              <Link href="/" className="mt-8 inline-block text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-black">
                Retour à l’accueil
              </Link>
            </>
          )}
        </div>
      </main>
      <PiedDePage />
    </>
  );
}
