import { describe, expect, it } from "vitest";

import { formaterPeriode } from "../src/lib/dates";
import { formaterNom } from "../src/lib/noms";

describe("formaterNom", () => {
  it.each([
    ["baba traoré", "Baba Traoré"],
    ["MAMADOU ALPHA BARRY", "Mamadou Alpha Barry"],
    ["  Moussa   M  mah Soumah ", "Moussa M Mah Soumah"],
    ["n'famoussa camara", "N'Famoussa Camara"],
    ["jean-pierre kourouma", "Jean-Pierre Kourouma"],
    ["john mcdonald", "John McDonald"],
    ["Elhadj Ibrahima 1 Bah", "Elhadj Ibrahima Bah"],
    ["Mamadou Saliou Dit Sow", "Mamadou Saliou dit Sow"],
    ["marie DE la fontaine", "Marie de La Fontaine"],
    ["De Souza", "De Souza"], // particule en tête : majuscule conservée
  ])("%s → %s", (brut, attendu) => {
    expect(formaterNom(brut)).toBe(attendu);
  });
});

describe("formaterPeriode", () => {
  const d = (s: string) => new Date(s);

  it("même jour", () => {
    expect(formaterPeriode(d("2026-05-15"), d("2026-05-15"))).toBe("le 15 mai 2026");
  });
  it("même mois (cas FODR-4)", () => {
    expect(formaterPeriode(d("2026-05-15"), d("2026-05-16"))).toBe("du 15 au 16 mai 2026");
  });
  it("1er du mois", () => {
    expect(formaterPeriode(d("2026-06-01"), d("2026-06-03"))).toBe("du 1er au 3 juin 2026");
  });
  it("mois différents", () => {
    expect(formaterPeriode(d("2026-04-28"), d("2026-05-02"))).toBe("du 28 avril au 2 mai 2026");
  });
  it("années différentes", () => {
    expect(formaterPeriode(d("2026-12-30"), d("2027-01-02"))).toBe("du 30 décembre 2026 au 2 janvier 2027");
  });
  it("refuse une fin avant le début", () => {
    expect(() => formaterPeriode(d("2026-05-16"), d("2026-05-15"))).toThrow();
  });
  it("refuse une date invalide", () => {
    expect(() => formaterPeriode(d("pas une date"), d("2026-05-15"))).toThrow();
  });
});
