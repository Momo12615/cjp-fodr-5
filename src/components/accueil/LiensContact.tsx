import { Mail, MessageCircle, Phone } from "lucide-react";

import { CONTACT, lienWhatsapp, RESEAUX } from "@/lib/site";

import { IconeFacebook } from "./IconeFacebook";

/** Moyens de contacter le CJP renseignés dans src/lib/site.ts (les vides sont omis). */
export function LiensContact({ sombre = false }: { sombre?: boolean }) {
  const whatsapp = lienWhatsapp();
  const liens = [
    CONTACT.email && { href: `mailto:${CONTACT.email}`, libelle: CONTACT.email, icone: <Mail className="h-4 w-4" /> },
    CONTACT.telephone && {
      href: `tel:${CONTACT.telephone.replace(/\s/g, "")}`,
      libelle: CONTACT.telephone,
      icone: <Phone className="h-4 w-4" />,
    },
    whatsapp && { href: whatsapp, libelle: "WhatsApp", icone: <MessageCircle className="h-4 w-4" /> },
    ...RESEAUX.map((r) => ({
      href: r.url,
      libelle: `${r.libelle} du CJP`,
      icone: r.libelle === "Facebook" ? <IconeFacebook className="h-4 w-4" /> : null,
    })),
  ].filter((l): l is { href: string; libelle: string; icone: React.ReactElement } => Boolean(l));

  if (liens.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-2">
      {liens.map((l) => {
        const externe = l.href.startsWith("http");
        return (
          <li key={l.href}>
            <a
              href={l.href}
              {...(externe ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-semibold tracking-wide transition-colors ${
                sombre
                  ? "border-white/15 text-white/80 hover:border-primary hover:text-primary"
                  : "border-black/10 text-black/70 hover:border-primary hover:text-primary"
              }`}
            >
              {l.icone}
              {l.libelle}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
