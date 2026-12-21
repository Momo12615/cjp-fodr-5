import { redirect } from "next/navigation";

import { exigerAdmin } from "@/lib/auth/dal";

/** Ancienne adresse : la modification se fait dans une fenêtre sur la liste. */
export default async function PageFormation({ params }: PageProps<"/admin/formations/[id]">) {
  await exigerAdmin();
  const { id } = await params;
  redirect(`/admin/formations?modifier=${encodeURIComponent(id)}`);
}
