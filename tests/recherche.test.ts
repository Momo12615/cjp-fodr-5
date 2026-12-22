import { describe, expect, it } from "vitest";

import { genererCode } from "../src/lib/codes";
import { analyserRequete, lireCode, MOTS_MAX, normaliserNom, ressembleATelephone } from "../src/lib/recherche";

describe("normaliserNom", () => {
  it("retire accents, casse et ponctuation", () => {
    expect(normaliserNom("  Mamadou CHÉRIF   Diallo ")).toBe("mamadou cherif diallo");
    expect(normaliserNom("N’Faly Œuvre")).toBe("n'faly oeuvre");
    expect(normaliserNom("Bah,  Aïssatou!")).toBe("bah aissatou");
  });
});

describe("lireCode", () => {
  it("reconnaît un code saisi librement", () => {
    expect(lireCode("cjp-26-7k3q9x")).toBe("CJP-26-7K3Q9X");
    expect(lireCode(" CJP 26 7K3Q9X ")).toBe("CJP-26-7K3Q9X");
    expect(lireCode("CJP267K3Q9X")).toBe("CJP-26-7K3Q9X");
  });
  it("refuse le reste", () => {
    expect(lireCode("CJP-26-7K3")).toBeNull();
    expect(lireCode("diallo")).toBeNull();
  });
});

describe("analyserRequete", () => {
  it("exige au moins 3 caractères utiles", () => {
    expect(analyserRequete("ab").type).toBe("trop-court");
    expect(analyserRequete(" a-b ").type).toBe("trop-court");
    expect(analyserRequete("a b c d").type).toBe("trop-court"); // aucun mot de 2 lettres
  });
  it("découpe en mots uniques, plafonnés", () => {
    expect(analyserRequete("Diallo  diallo Mamadou")).toEqual({ type: "nom", mots: ["diallo", "mamadou"] });
    const r = analyserRequete("aa bb cc dd ee ff gg hh");
    expect(r.type === "nom" && r.mots.length).toBe(MOTS_MAX);
  });
  it("reconnaît un numéro de téléphone complet, écrit de plusieurs façons", () => {
    for (const saisie of ["627995550", "627 99 55 50", "+224 627 99 55 50", "00224627995550", "627-99-55-50"]) {
      expect(analyserRequete(saisie)).toEqual({ type: "telephone", telephone: "+224627995550" });
    }
  });
  it("refuse un morceau de numéro au lieu de le chercher", () => {
    expect(analyserRequete("627995")).toEqual({ type: "telephone-invalide" });
    expect(analyserRequete("62799555")).toEqual({ type: "telephone-invalide" });
    expect(ressembleATelephone("diallo 62")).toBe(false);
    expect(analyserRequete("2026").type).toBe("nom"); // trop peu de chiffres : reste une recherche par nom
  });
  it("priorise le code", () => {
    expect(analyserRequete("cjp-26-abcdef")).toEqual({ type: "code", code: "CJP-26-ABCDEF" });
  });
});

describe("genererCode", () => {
  it("produit un code relisible par lireCode, sans caractères ambigus", () => {
    for (let i = 0; i < 200; i++) {
      const code = genererCode(2026);
      expect(code).toMatch(/^CJP-26-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
      expect(lireCode(code)).toBe(code);
    }
  });
});
