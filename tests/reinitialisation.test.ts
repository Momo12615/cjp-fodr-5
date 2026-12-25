import { afterEach, describe, expect, it, vi } from "vitest";

import { htmlReinitialisation, lienUtilisable, texteReinitialisation } from "../src/lib/reinitialisation";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "pirate.example" }) }));

describe("mot de passe oublié", () => {
  const maintenant = new Date("2026-12-25T12:00:00Z");
  it("lien valable une fois et avant son expiration", () => {
    const expireLe = new Date("2026-12-25T13:00:00Z");
    expect(lienUtilisable({ expireLe, utiliseLe: null }, maintenant)).toBe(true);
    expect(lienUtilisable({ expireLe, utiliseLe: maintenant }, maintenant)).toBe(false);
    expect(lienUtilisable({ expireLe: maintenant, utiliseLe: null }, maintenant)).toBe(false);
  });

  it("e-mail : nom échappé, lien et durée", () => {
    const c = { nom: "<b>Awa</b>", lien: "https://exemple.org/reinitialisation/abc" };
    const html = htmlReinitialisation({ ...c, cidLogo: null });
    expect(html).not.toContain("<b>Awa");
    expect(html).toContain(`href="${c.lien}"`);
    expect(html).toContain("1 heure");
    expect(texteReinitialisation(c)).toContain(c.lien);
  });
});

describe("origineSure", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("en production, n'utilise jamais l'hôte de la requête", async () => {
    const { origineSure } = await import("../src/lib/origine");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(await origineSure()).toBeNull();
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "www.exemple.org");
    expect(await origineSure()).toBe("https://www.exemple.org");
    vi.stubEnv("SITE_URL", "https://exemple.org/");
    expect(await origineSure()).toBe("https://exemple.org");
  });
});
