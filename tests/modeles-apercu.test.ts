import { describe, expect, it } from "vitest";

import { lireDemandeApercu } from "../src/lib/apercu";
import { formaterNom } from "../src/lib/noms";
import { genererCertificat } from "../src/lib/pdf/genererCertificat";
import { estModele, MODELE_PAR_DEFAUT, MODELES, modelePour } from "../src/lib/pdf/modeles";

describe("modèles de certificat", () => {
  it("connaît le modèle par défaut et refuse les inconnus", () => {
    expect(estModele(MODELE_PAR_DEFAUT)).toBe(true);
    expect(MODELES[MODELE_PAR_DEFAUT].nom).toBeTruthy();
    expect(estModele("inexistant")).toBe(false);
    expect(estModele("toString")).toBe(false);
  });
});

describe("modèle Charte CJP", () => {
  it("produit un PDF lisible, texte et QR décalés au centre de son cadre", async () => {
    const r = await genererCertificat({
      nom: "Fatoumata Binta Mariama Aïssatou Kadiatou Diallo Bah",
      formation: "Introduction à l'intelligence artificielle appliquée à l'agriculture durable en Guinée",
      dateDebut: new Date("2027-05-07"),
      dateFin: new Date("2027-05-08"),
      evenement: "FODR-5",
      code: "CJP-27-TEST01",
      urlVerification: "https://exemple.cjp/verifier/CJP-27-TEST01",
      modele: "cjp",
    });
    expect(r.rapport.deborde).toBe(false);
    expect(new TextDecoder().decode(r.pdf.slice(0, 5))).toBe("%PDF-");
    expect(MODELES.cjp.decalageX).toBeGreaterThan(0);
    expect(MODELES.classique.decalageX).toBe(0);
  });
});

describe("modèle d'édition (FODR-5)", () => {
  it("ne s'applique qu'aux certificats de son édition", () => {
    expect(modelePour("fodr5", "FODR-5")).toBe("fodr5");
    expect(modelePour("fodr5", " FODR-5 ")).toBe("fodr5");
    expect(modelePour("fodr5", "FODR-4")).toBe(MODELE_PAR_DEFAUT);
    expect(modelePour("fodr5", null)).toBe(MODELE_PAR_DEFAUT);
  });

  it("laisse les modèles généraux s'appliquer à toutes les éditions", () => {
    expect(modelePour("cjp", "FODR-4")).toBe("cjp");
    expect(modelePour("classique", null)).toBe("classique");
  });

  it("produit un PDF sans débordement avec un nom sur deux lignes", async () => {
    const r = await genererCertificat({
      nom: "Fatoumata Binta Mariama Aïssatou Kadiatou Diallo Bah",
      formation: "Introduction à l'intelligence artificielle appliquée à l'agriculture durable",
      dateDebut: new Date("2027-05-07"),
      dateFin: new Date("2027-05-08"),
      evenement: "FODR-5",
      code: "CJP-27-TEST02",
      urlVerification: "https://exemple.cjp/verifier/CJP-27-TEST02",
      modele: "fodr5",
    });
    expect(r.rapport.deborde).toBe(false);
    expect(r.rapport.lignesNom).toBe(2);
  });
});

describe("lireDemandeApercu", () => {
  const p = (o: Record<string, string>) => new URLSearchParams(o);

  it("met le nom en forme et accepte un événement vide", () => {
    const r = lireDemandeApercu(p({ nom: "aminata  CAMARA", formation: "Réseaux", debut: "2027-05-07", fin: "2027-05-08" }), formaterNom);
    expect(r.ok && r.demande.nom).toBe("Aminata Camara");
    expect(r.ok && r.demande.evenement).toBeNull();
  });

  it("signale les champs manquants et les dates inversées", () => {
    const r = lireDemandeApercu(p({ nom: "", formation: "", debut: "2027-05-08", fin: "2027-05-07" }), formaterNom);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erreurs).toHaveLength(3);
  });
});

describe("filigrane", () => {
  it("produit un PDF valide avec ou sans filigrane", async () => {
    const base = {
      nom: "Prénom Nom",
      formation: "Intitulé de la formation",
      dateDebut: new Date("2027-05-07"),
      dateFin: new Date("2027-05-08"),
      evenement: "FODR-5",
      code: "CJP-APERCU",
      urlVerification: "https://exemple.cjp/verifier/CJP-APERCU",
      modele: "classique" as const,
    };
    const sans = await genererCertificat(base);
    const avec = await genererCertificat({ ...base, filigrane: "APERÇU" });
    expect(new TextDecoder().decode(avec.pdf.slice(0, 5))).toBe("%PDF-");
    expect(avec.pdf.length).toBeGreaterThan(sans.pdf.length);
  });
});
