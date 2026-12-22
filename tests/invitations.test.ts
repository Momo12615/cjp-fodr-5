import { describe, expect, it } from "vitest";

import { empreinteJeton, nouveauJeton } from "../src/lib/auth/jetons";
import {
  estRoleAdmin,
  htmlInvitation,
  jetonPlausible,
  statutInvitation,
  texteInvitation,
  type ContenuInvitation,
} from "../src/lib/invitations";

describe("jetons d'invitation", () => {
  it("génère un jeton de 43 caractères et son empreinte SHA-256", () => {
    const { jeton, hash } = nouveauJeton();
    expect(jetonPlausible(jeton)).toBe(true);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(empreinteJeton(jeton)).toBe(hash);
    expect(hash).not.toContain(jeton);
  });

  it("donne un jeton différent à chaque fois", () => {
    expect(nouveauJeton().jeton).not.toBe(nouveauJeton().jeton);
  });

  it("écarte les jetons mal formés", () => {
    expect(jetonPlausible("")).toBe(false);
    expect(jetonPlausible("abc")).toBe(false);
    expect(jetonPlausible(`${"a".repeat(42)}/`)).toBe(false);
    expect(jetonPlausible("a".repeat(44))).toBe(false);
  });
});

describe("statutInvitation", () => {
  const maintenant = new Date("2026-12-22T12:00:00Z");
  const base = { expireLe: new Date("2026-12-23T12:00:00Z"), accepteeLe: null, annuleeLe: null };

  it("en attente, expirée, acceptée, annulée", () => {
    expect(statutInvitation(base, maintenant)).toBe("en_attente");
    expect(statutInvitation({ ...base, expireLe: maintenant }, maintenant)).toBe("expiree");
    expect(statutInvitation({ ...base, accepteeLe: maintenant }, maintenant)).toBe("acceptee");
    expect(statutInvitation({ ...base, annuleeLe: maintenant }, maintenant)).toBe("annulee");
  });

  it("une invitation acceptée le reste même après expiration", () => {
    expect(statutInvitation({ ...base, expireLe: new Date(0), accepteeLe: new Date(0) }, maintenant)).toBe("acceptee");
  });
});

describe("rôles", () => {
  it("reconnaît les deux rôles et rien d'autre", () => {
    expect(estRoleAdmin("ADMIN")).toBe(true);
    expect(estRoleAdmin("SUPER_ADMIN")).toBe(true);
    expect(estRoleAdmin("toString")).toBe(false);
    expect(estRoleAdmin("admin")).toBe(false);
  });
});

describe("e-mail d'invitation", () => {
  const c: ContenuInvitation = {
    nom: 'Aïssatou <script>alert("x")</script>',
    invitant: "Fodé & co",
    role: "ADMIN",
    lien: "https://exemple.org/invitation/abc?x=1&y=2",
    cidLogo: "logo@cjp",
  };

  it("échappe le HTML des noms et du lien", () => {
    const html = htmlInvitation(c);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Fodé &amp; co");
    expect(html).toContain('href="https://exemple.org/invitation/abc?x=1&amp;y=2"');
  });

  it("joint le logo seulement s'il est fourni", () => {
    expect(htmlInvitation(c)).toContain('src="cid:logo@cjp"');
    expect(htmlInvitation({ ...c, cidLogo: null })).not.toContain("cid:");
  });

  it("version texte : lien complet, rôle et durée", () => {
    const t = texteInvitation(c);
    expect(t).toContain(c.lien);
    expect(t).toContain("« Admin »");
    expect(t).toContain("72 heures");
  });
});
