import { describe, expect, it } from "vitest";

import { celluleCsv, filtreRecherche, ligneCsv, nomComplet, validerCandidat, whereCandidats } from "../src/lib/candidats";

const base = { prenom: "mamadou  alpha", nom: "DIALLO", email: "", telephone: "", majCertificats: true };

describe("validerCandidat", () => {
  it("met les noms en forme et vide les champs facultatifs", () => {
    const r = validerCandidat(base);
    expect(r).toEqual({
      ok: true,
      donnees: { prenom: "Mamadou Alpha", nom: "Diallo", email: null, telephone: null, majCertificats: true },
    });
  });

  it("exige un prénom", () => {
    const r = validerCandidat({ ...base, prenom: "   " });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erreurs.prenom).toBeDefined();
  });

  it("vérifie l'e-mail et le met en minuscules", () => {
    expect(validerCandidat({ ...base, email: "pas-un-mail" }).ok).toBe(false);
    const r = validerCandidat({ ...base, email: " Fode@Exemple.COM " });
    expect(r.ok && r.donnees.email).toBe("fode@exemple.com");
  });

  it("accepte un numéro guinéen et refuse les lettres", () => {
    const r = validerCandidat({ ...base, telephone: "+224 620-00-00-00" });
    expect(r.ok && r.donnees.telephone).toBe("+224 620 00 00 00");
    expect(validerCandidat({ ...base, telephone: "abc123" }).ok).toBe(false);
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

  it("ajoute la formation choisie et ne filtre rien si tout est vide", () => {
    expect(whereCandidats("", "")).toEqual({ AND: [] });
    expect(whereCandidats("", "f1")).toEqual({ AND: [{ inscriptions: { some: { formationId: "f1" } } }] });
  });
});
