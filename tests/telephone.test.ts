import { describe, expect, it } from "vitest";

import { formaterTelephone, normaliserTelephone } from "../src/lib/telephone";

describe("normaliserTelephone", () => {
  it("ramène toutes les écritures d'un numéro guinéen à la même forme", () => {
    const attendu = "+224620123456";
    for (const s of ["620 12 34 56", "620123456", "+224 620-12-34-56", "00224 620 12 34 56", "224620123456", "(+224) 620.12.34.56"]) {
      expect(normaliserTelephone(s), s).toBe(attendu);
    }
  });

  it("accepte les fixes en 3 et les numéros étrangers avec indicatif", () => {
    expect(normaliserTelephone("30 45 12 34 5")).toBe("+224304512345");
    expect(normaliserTelephone("+33 6 12 34 56 78")).toBe("+33612345678");
    expect(normaliserTelephone("0033612345678")).toBe("+33612345678");
  });

  it("refuse les numéros incomplets, les lettres et les étrangers sans indicatif", () => {
    for (const s of ["", "62012345", "6201234567", "+224 520 12 34 56", "abc620123456", "0612345678", "+12"]) {
      expect(normaliserTelephone(s), s).toBeNull();
    }
  });
});

describe("formaterTelephone", () => {
  it("affiche les numéros guinéens par groupes", () => {
    expect(formaterTelephone("+224620123456")).toBe("+224 620 12 34 56");
    expect(formaterTelephone("+33612345678")).toBe("+33612345678");
    expect(formaterTelephone(null)).toBe("");
  });
});
