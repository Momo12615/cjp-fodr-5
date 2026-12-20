import { describe, expect, it } from "vitest";

import {
  ajusterNom,
  ajusterParagraphe,
  decouperEnLignes,
  largeurLigne,
  type Ligne,
  type Mesureur,
} from "../src/lib/pdf/miseEnPage";

/** Police fictive à chasse fixe : chaque caractère fait la moitié de la taille. */
const mesurer: Mesureur = (texte, _italique, taille) => texte.length * taille * 0.5;
const texteDe = (l: Ligne) => l.map((s) => s.texte).join("");

describe("decouperEnLignes", () => {
  it("garde tout sur une ligne quand ça tient", () => {
    const lignes = decouperEnLignes([{ texte: "un deux trois", italique: false }], mesurer, 10, 1000);
    expect(lignes.map(texteDe)).toEqual(["un deux trois"]);
  });

  it("coupe aux espaces sans dépasser la largeur, sans espace en fin de ligne", () => {
    // 10 pt → 5 pt par caractère ; largeur 50 → 10 caractères par ligne
    const lignes = decouperEnLignes([{ texte: "aaaa bbbb cccc dddd", italique: false }], mesurer, 10, 50);
    expect(lignes.map(texteDe)).toEqual(["aaaa bbbb", "cccc dddd"]);
    for (const l of lignes) expect(largeurLigne(l, mesurer, 10)).toBeLessThanOrEqual(50);
  });

  it("ne coupe pas entre un guillemet et le mot en italique qui le suit", () => {
    const lignes = decouperEnLignes(
      [
        { texte: "aaaa «\u00A0", italique: false },
        { texte: "titre", italique: true },
        { texte: "\u00A0» fin", italique: false },
      ],
      mesurer,
      10,
      40, // 8 caractères
    );
    expect(lignes.map(texteDe)).toEqual(["aaaa", "«\u00A0titre\u00A0»", "fin"]);
    // Le style est conservé morceau par morceau
    expect(lignes[1]).toEqual([
      { texte: "«\u00A0", italique: false },
      { texte: "titre", italique: true },
      { texte: "\u00A0»", italique: false },
    ]);
  });

  it("place un mot trop long seul sur sa ligne plutôt que de boucler", () => {
    const lignes = decouperEnLignes([{ texte: "a tresloooooongmot b", italique: false }], mesurer, 10, 30);
    expect(lignes.map(texteDe)).toEqual(["a", "tresloooooongmot", "b"]);
  });
});

describe("ajusterParagraphe", () => {
  const options = { tailleMax: 16, tailleMin: 12, largeurMax: 100, lignesMax: 2, pas: 1 };

  it("garde la taille maximale si le texte tient", () => {
    const r = ajusterParagraphe([{ texte: "court", italique: false }], mesurer, options);
    expect(r).toMatchObject({ taille: 16, deborde: false });
  });

  it("réduit la taille jusqu'à tenir dans le nombre de lignes", () => {
    // Largeur 100 : à 16 et 15 pt, 12,5 et 13,3 caractères par ligne → 3 lignes ;
    // à 14 pt, 14,3 caractères → « aaaa bbbb cccc » (14) + « dddd eeee » = 2 lignes.
    const r = ajusterParagraphe([{ texte: "aaaa bbbb cccc dddd eeee", italique: false }], mesurer, options);
    expect(r.deborde).toBe(false);
    expect(r.taille).toBe(14);
    expect(r.lignes.map(texteDe)).toEqual(["aaaa bbbb cccc", "dddd eeee"]);
  });

  it("signale le débordement quand même la taille minimale ne suffit pas", () => {
    const r = ajusterParagraphe([{ texte: "mot ".repeat(50), italique: false }], mesurer, options);
    expect(r).toMatchObject({ taille: 12, deborde: true });
  });
});

describe("ajusterNom", () => {
  const mesurerNom = (t: string, taille: number) => t.length * taille * 0.5;
  const options = {
    tailleMax: 55,
    tailleMin: 34,
    tailleMaxDeuxLignes: 32,
    tailleMinDeuxLignes: 22,
    largeurMax: 700,
  };

  it("nom court : taille maximale, une ligne", () => {
    expect(ajusterNom("Baba Traoré", mesurerNom, options)).toEqual({ taille: 55, lignes: ["Baba Traoré"], deborde: false });
  });

  it("nom moyen : taille réduite, toujours une ligne", () => {
    const r = ajusterNom("Elhadj Mamadou Alpha Oumar Diallo", mesurerNom, options);
    expect(r.lignes).toHaveLength(1);
    expect(r.taille).toBeLessThan(55);
    expect(r.taille).toBeGreaterThanOrEqual(34);
    expect(mesurerNom(r.lignes[0], r.taille)).toBeLessThanOrEqual(700);
  });

  it("nom très long : deux lignes équilibrées", () => {
    const r = ajusterNom("Elhadj Mamadou Saliou Alpha Oumar Ibrahima Diallo Barry Soumah", mesurerNom, options);
    expect(r.deborde).toBe(false);
    expect(r.lignes).toEqual(["Elhadj Mamadou Saliou Alpha Oumar", "Ibrahima Diallo Barry Soumah"]);
    for (const l of r.lignes) expect(mesurerNom(l, r.taille)).toBeLessThanOrEqual(700);
  });

  it("un seul mot démesuré : signalé, sans planter", () => {
    expect(ajusterNom("x".repeat(100), mesurerNom, options)).toMatchObject({ deborde: true, lignes: ["x".repeat(100)] });
  });
});
