"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Modal } from "@/components/ui/Modal";

/** Fenêtre de création ou de modification ; la fermer revient à la liste. */
export function FenetreFormation({ titre, sousTitre, children }: { titre: string; sousTitre?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Modal titre={titre} sousTitre={sousTitre} onFermer={() => router.replace("/admin/formations", { scroll: false })}>
      {children}
    </Modal>
  );
}
