import { ExternalLink } from "lucide-react";
import { cacheLife } from "next/cache";
import Link from "next/link";

import { LiensContact } from "@/components/accueil/LiensContact";
import { Logo } from "@/components/Logo";
import { periodeCourte } from "@/lib/dates";
import { editionEnCours } from "@/lib/editions";
import { parcours } from "@/lib/parcours";
import { EDITION_PRECEDENTE, SITE_OFFICIEL, SLOGAN } from "@/lib/site";

/** Année courante, mise en cache (recalculée chaque jour) : la page reste prérendue. */
async function AnneeCourante() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const LIENS = [
  { href: "/#formations", libelle: "Formations" },
  { href: "/#a-propos", libelle: "À propos du CJP" },
  { href: "/#impact", libelle: "Impact sur l'emploi" },
  { href: "/#galerie", libelle: `${EDITION_PRECEDENTE.code} en images` },
  { href: "/#aide", libelle: "Aide" },
  { href: "/confidentialite", libelle: "Mentions et confidentialité" },
];

/** Pied de page public, d'après le Footer du site CJP, complété (liens, contact). */
export async function PiedDePage() {
  const [forum, etapes] = await Promise.all([editionEnCours(), parcours()]);
  const periode = periodeCourte(new Date(`${forum.debut}T00:00:00Z`), new Date(`${forum.fin}T00:00:00Z`));
  return (
    <footer className="relative overflow-hidden border-t border-white/5 bg-black font-outfit text-sm text-white">
      <div className="container mx-auto grid gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1.2fr] md:px-12">
        <div>
          <Logo hauteur={48} />
          <p className="mt-5 max-w-xs text-white/50 italic">«&nbsp;{SLOGAN}&nbsp;»</p>
          <p className="mt-3 text-[11px] font-semibold uppercase leading-relaxed tracking-[0.3em] text-white/30">
            Département Informatique · Université de Labé
          </p>
        </div>
        <nav aria-label="Liens du pied de page">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">Plateforme</p>
          <ul className="mt-4 flex flex-col gap-2">
            {[{ href: "/#evenement", libelle: `${forum.code} · ${periode}` }, ...LIENS, { href: "/#parcours", libelle: `Nos éditions ${etapes[0]?.annee} — ${etapes.at(-1)?.annee}` }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-white/60 hover:text-primary">
                  {l.libelle}
                </Link>
              </li>
            ))}
            {SITE_OFFICIEL && (
              <li>
                <a
                  href={SITE_OFFICIEL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-white/60 hover:text-primary"
                >
                  Site officiel du CJP <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            )}
          </ul>
        </nav>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">Contact</p>
          <div className="mt-4">
            <LiensContact sombre />
          </div>
        </div>
      </div>
      <div className="border-t border-white/5 py-4">
        <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 md:flex-row md:px-12">
          <span className="text-xs font-bold uppercase tracking-widest text-white/50">
            © <AnneeCourante /> Club des Jeunes Programmeurs
          </span>
          <span className="text-xs font-semibold uppercase tracking-widest text-white/30">Certificats de formation</span>
        </div>
      </div>
    </footer>
  );
}
