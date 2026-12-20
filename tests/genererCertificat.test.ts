import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { construireParagraphe, genererCertificat, type DonneesCertificat } from "../src/lib/pdf/genererCertificat";

const BASE: DonneesCertificat = {
  nom: "Baba Traoré",
  formation: "Initiation à la Cybersécurité",
  dateDebut: new Date("2026-05-15"),
  dateFin: new Date("2026-05-16"),
  evenement: "FODR-4",
  code: "CJP-26-TEST01",
  urlVerification: "https://exemple.cjp/verifier/CJP-26-TEST01",
  delivreLe: new Date("2026-05-16T12:00:00Z"),
};

const texte = (d: Parameters<typeof construireParagraphe>[0]) =>
  construireParagraphe(d)
    .map((s) => s.texte)
    .join("")
    .replaceAll("\u00A0", " ");

describe("construireParagraphe", () => {
  it("reprend la phrase de l'ancien certificat, avec la période calculée", () => {
    expect(texte(BASE)).toBe(
      "Nous, C.J.P, certifions que Baba Traoré a suivi et complété avec succès la formation intitulée " +
        "« Initiation à la Cybersécurité », qui s’est déroulée du 15 au 16 mai 2026 lors du FODR-4.",
    );
  });

  it("élide « que » devant une voyelle", () => {
    expect(texte({ ...BASE, nom: "Abdoulaye Sow" })).toContain("certifions qu’Abdoulaye Sow a suivi");
    expect(texte({ ...BASE, nom: "Élise Camara" })).toContain("certifions qu’Élise");
  });

  it("omet « lors du » sans événement", () => {
    expect(texte({ ...BASE, evenement: null })).toMatch(/du 15 au 16 mai 2026\.$/);
  });

  it("met le nom et la formation en italique, le reste en romain", () => {
    const italiques = construireParagraphe(BASE)
      .filter((s) => s.italique)
      .map((s) => s.texte);
    expect(italiques).toEqual(["Baba Traoré", "Initiation à la Cybersécurité"]);
  });
});

describe("genererCertificat", () => {
  it("produit un PDF d'une page au format du modèle, avec métadonnées", async () => {
    const { pdf, rapport } = await genererCertificat(BASE);
    const doc = await PDFDocument.load(pdf);

    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(841.92, 1);
    expect(height).toBeCloseTo(595.32, 1);
    expect(doc.getTitle()).toBe("Certificat de formation – Baba Traoré");
    expect(doc.getKeywords()).toBe("CJP-26-TEST01");

    expect(rapport).toEqual({ tailleNom: 55, lignesNom: 1, tailleTexte: 15.96, lignesTexte: 2, deborde: false });
    expect(pdf.length).toBeLessThan(600 * 1024); // le modèle fait ~350 Ko
  });

  it("ne déborde pas sur le cas qui sortait de la page avec l'ancien générateur", async () => {
    const { rapport } = await genererCertificat({ ...BASE, nom: "Elhadj Mamadou Alpha Oumar Diallo Barry" });
    expect(rapport.deborde).toBe(false);
    expect(rapport.lignesNom).toBe(1);
    expect(rapport.tailleNom).toBeLessThan(55);
  });

  it("passe sur deux lignes pour un nom très long avec une formation très longue", async () => {
    const { rapport } = await genererCertificat({
      ...BASE,
      nom: "Elhadj Mamadou Saliou Alpha Oumar Ibrahima Diallo Barry Soumah",
      formation:
        "Automatisation intelligente des tâches avec n8n et les LLM : gagne du temps, multiplie ta productivité et libère ta créativité",
    });
    expect(rapport).toMatchObject({ lignesNom: 2, deborde: false });
    expect(rapport.lignesTexte).toBeLessThanOrEqual(4);
  });

  it("refuse un nom vide", async () => {
    await expect(genererCertificat({ ...BASE, nom: "   " })).rejects.toThrow("Le nom est vide");
  });
});
