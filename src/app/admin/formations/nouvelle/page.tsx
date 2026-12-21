import { redirect } from "next/navigation";

import { exigerAdmin } from "@/lib/auth/dal";

/** Ancienne adresse : la création se fait dans une fenêtre sur la liste. */
export default async function NouvelleFormation() {
  await exigerAdmin();
  redirect("/admin/formations?nouvelle=1");
}
