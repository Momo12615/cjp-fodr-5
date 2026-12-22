import { BookOpen, ClipboardList, Crown, HeartHandshake, Megaphone, UserRound, UsersRound, Vault, type LucideIcon } from "lucide-react";

import type { IconeComite } from "@/lib/organigramme";

const ICONES: Record<IconeComite, LucideIcon> = {
  couronne: Crown,
  equipe: UsersRound,
  organisation: ClipboardList,
  communication: Megaphone,
  formation: BookOpen,
  ressources: HeartHandshake,
  tresor: Vault,
  membre: UserRound,
};

/** Pictogramme d'un poste du comité (quand le membre n'a pas de photo). */
export function PictoComite({ icone, className }: { icone: IconeComite; className?: string }) {
  const Icone = ICONES[icone];
  return <Icone aria-hidden="true" className={className} strokeWidth={1.8} />;
}
