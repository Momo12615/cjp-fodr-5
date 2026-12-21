import { describe, expect, it } from "vitest";

import {
  celluleCsv,
  filtreRecherche,
  ligneCsv,
  nomComplet,
  validerCandidat,
  validerInscription,
  whereCandidats,
} from "../src/lib/candidats";

const base = {
  prenom: "mamadou  alpha",
  nom: "DIALLO",
  sexe: "M",
  telephone: "620 00 00 00",
  email: "",
  licence: "L2",
  departement: "Informatique",
  majCertificats: true,
};

const sansFiltre = { q: "", formation: "", sexe: "", licence: "", departement: "" };

describe("validerCandidat", () => {
  it("met les noms en forme, normalise le téléphone et vide l'e-mail facultatif", () => {
    expect(validerCandidat(base)).toEqual({
      ok: true,
      donnees: {
        prenom: "Mamadou Alpha",
        nom: "Diallo",
        sexe: "M",
        telephone: "+224620000000",
        email: null,
        licence: "L2",
        departement: "Informatique",
        majCertificats: true,
      },
    });
  });

  it("exige prénom, sexe, téléphone, licence et département", () => {
    const r = validerCandidat({ ...base, prenom: "  ", sexe: "", telephone: "", licence: "", departement: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.erreurs).sort()).toEqual(["departement", "licence", "prenom", "sexe", "telephone"]);
    }
  });

  it("n'accepte que L1, L2, L3 et les départements de la liste", () => {
    expect(validerCandidat({ ...base, licence: "M1" }).ok).toBe(false);
    expect(validerCandidat({ ...base, departement: "Médecine spatiale" }).ok).toBe(false);
  });

  it("vérifie l'e-mail et le met en minuscules", () => {
    expect(validerCandidat({ ...base, email: "pas-un-mail" }).ok).toBe(false);
    const r = validerCandidat({ ...base, email: " Fode@Exemple.COM " });
    expect(r.ok && r.donnees.email).toBe("fode@exemple.com");
  });

  it("refuse un numéro avec des lettres", () => {
    expect(validerCandidat({ ...base, telephone: "abc123" }).ok).toBe(false);
  });
});

describe("validerInscription", () => {
  it("exige une formation", () => {
    const { majCertificats: _m, ...fiche } = base;
    void _m;
    const r = validerInscription({ ...fiche, formationId: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erreurs.formationId).toBeDefined();
    expect(validerInscription({ ...fiche, formationId: "f1" }).ok).toBe(true);
  });
});

describe("nomComplet", () => {
  it("assemble et met en forme, sans espace en trop si le nom est vide", () => {
    expect(nomComplet("aissatou", "de  souza")).toBe("Aissatou de Souza");
    expect(nomComplet("Mohamed", "")).toBe("Mohamed");
  });
});

describe("export CSV", () => {
  it("neutralise les formules Excel", () => {
    expect(celluleCsv("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(celluleCsv("+224 620")).toBe("'+224 620");
    expect(celluleCsv("@cmd")).toBe("'@cmd");
  });

  it("protège les séparateurs et les guillemets", () => {
    expect(ligneCsv(["a;b", 'il a dit "oui"', null, 3])).toBe('"a;b";"il a dit ""oui""";;3');
  });
});

describe("recherche admin", () => {
  it("un filtre par mot, avec le nom sans accents des certificats", () => {
    const f = filtreRecherche("  Chérif   diallo ");
    expect(f).toHaveLength(2);
    expect(JSON.stringify(f[0])).toContain('"nomNormalise":{"contains":"cherif"}');
  });

  it("ajoute les filtres choisis et ignore les valeurs inconnues", () => {
    expect(whereCandidats(sansFiltre)).toEqual({ AND: [] });
    expect(whereCandidats({ ...sansFiltre, formation: "f1", sexe: "F", licence: "L3", departement: "Biologie" })).toEqual({
      AND: [
        { inscriptions: { some: { formationId: "f1" } } },
        { sexe: "F" },
        { licence: "L3" },
        { departement: "Biologie" },
      ],
    });
    expect(whereCandidats({ ...sansFiltre, sexe: "toString", licence: "M2", departement: "x" })).toEqual({ AND: [] });
  });
});
