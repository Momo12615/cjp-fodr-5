import { describe, expect, it } from "vitest";

import { hacherMotDePasse, verifierMotDePasse } from "../src/lib/auth/motDePasse";
import { creerSlug, validerFormation, versDate, versIso, type SaisieFormation } from "../src/lib/formations";

const SAISIE: SaisieFormation = {
  titre: "  Initiation   à la Cybersécurité ",
  description: "",
  dateDebut: "2026-05-15",
  dateFin: "2026-05-16",
  evenement: "FODR-4",
  lieu: "",
  capacite: "",
  inscriptionsOuvertes: true,
};

describe("validerFormation", () => {
  it("accepte une saisie correcte et la nettoie", () => {
    const r = validerFormation(SAISIE);
    expect(r).toEqual({
      ok: true,
      donnees: {
        titre: "Initiation à la Cybersécurité",
        description: null,
        dateDebut: "2026-05-15",
        dateFin: "2026-05-16",
        evenement: "FODR-4",
        lieu: null,
        capacite: null,
        inscriptionsOuvertes: true,
      },
    });
  });

  it("convertit la capacité en nombre", () => {
    const r = validerFormation({ ...SAISIE, capacite: "40" });
    expect(r.ok && r.donnees.capacite).toBe(40);
  });

  it.each([
    [{ titre: "ab" }, "titre"],
    [{ dateDebut: "15/05/2026" }, "dateDebut"],
    [{ dateFin: "2026-05-14" }, "dateFin"],
    [{ capacite: "0" }, "capacite"],
    [{ capacite: "12.5" }, "capacite"],
    [{ capacite: "beaucoup" }, "capacite"],
    [{ evenement: "x".repeat(41) }, "evenement"],
  ])("refuse %j (erreur sur %s)", (modif, champ) => {
    const r = validerFormation({ ...SAISIE, ...modif });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erreurs).toHaveProperty(champ);
  });
});

describe("creerSlug", () => {
  it.each([
    ["Initiation à la Cybersécurité", "initiation-a-la-cybersecurite"],
    ["L’intégration de l’IA dans les pratiques pédagogiques", "l-integration-de-l-ia-dans-les-pratiques-pedagogiques"],
    ["Introduction et mise en œuvre de la Téléphonie IP en entreprise.", "introduction-et-mise-en-oeuvre-de-la-telephonie-ip-en-entreprise"],
    ["Entreprise Ressource Planning (ERP) odoo", "entreprise-ressource-planning-erp-odoo"],
    ["!!!", "formation"],
  ])("%s → %s", (titre, slug) => {
    expect(creerSlug(titre)).toBe(slug);
  });

  it("limite la longueur sans tiret final", () => {
    const slug = creerSlug("Automatisation intelligente des tâches avec n8n et les LLM : gagne du temps, multiplie ta productivité");
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("dates des formations", () => {
  it("aller-retour AAAA-MM-JJ sans décalage de fuseau", () => {
    expect(versIso(versDate("2026-05-15"))).toBe("2026-05-15");
    expect(versDate("2026-12-31").getUTCDate()).toBe(31);
  });
});

describe("mots de passe", () => {
  it("vérifie le bon mot de passe et refuse les autres", async () => {
    const h = await hacherMotDePasse("cheval-batterie-agrafe");
    expect(h).toMatch(/^scrypt\$32768\$8\$1\$[\w-]+\$[\w-]+$/);
    expect(await verifierMotDePasse("cheval-batterie-agrafe", h)).toBe(true);
    expect(await verifierMotDePasse("cheval-batterie-agrafE", h)).toBe(false);
    expect(await verifierMotDePasse("", h)).toBe(false);
  });

  it("sale chaque empreinte différemment", async () => {
    expect(await hacherMotDePasse("identique")).not.toBe(await hacherMotDePasse("identique"));
  });

  it("refuse une empreinte mal formée sans planter", async () => {
    expect(await verifierMotDePasse("x", "n'importe quoi")).toBe(false);
  });
});
