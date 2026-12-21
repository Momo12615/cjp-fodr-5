import { describe, expect, it } from "vitest";

import { analyserLogo, normaliserSiteWeb, TAILLE_MAX_LOGO } from "../src/lib/logos";

/** PNG 1×1 transparent */
const PNG = Uint8Array.from(
  Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64"),
);
const svg = (s: string) => new TextEncoder().encode(s);

describe("analyserLogo", () => {
  it("reconnaît un PNG à son contenu et lit ses dimensions", () => {
    expect(analyserLogo(PNG)).toEqual({ ok: true, logo: { type: "image/png", extension: "png", largeur: 1, hauteur: 1 } });
  });

  it("accepte un SVG simple et lit sa taille (width/height ou viewBox)", () => {
    const a = analyserLogo(svg('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120"><rect/></svg>'));
    expect(a.ok && a.logo).toMatchObject({ type: "image/svg+xml", largeur: 300, hauteur: 120 });
    const b = analyserLogo(svg('<svg viewBox="0 0 640 200"><path d="M0 0"/></svg>'));
    expect(b.ok && b.logo).toMatchObject({ largeur: 640, hauteur: 200 });
  });

  it("refuse un SVG qui contient du code", () => {
    for (const code of [
      '<svg><script>alert(1)</script></svg>',
      '<svg onload="alert(1)"></svg>',
      '<svg><a href="javascript:alert(1)">x</a></svg>',
      "<svg><foreignObject><iframe/></foreignObject></svg>",
    ]) {
      expect(analyserLogo(svg(code)).ok).toBe(false);
    }
  });

  it("refuse un fichier vide, trop lourd ou d'un autre format", () => {
    expect(analyserLogo(new Uint8Array()).ok).toBe(false);
    expect(analyserLogo(new Uint8Array(TAILLE_MAX_LOGO + 1)).ok).toBe(false);
    expect(analyserLogo(svg("%PDF-1.7 ...")).ok).toBe(false);
    expect(analyserLogo(svg("<html><body>pas un logo</body></html>")).ok).toBe(false);
  });
});

describe("normaliserSiteWeb", () => {
  it("ajoute https:// et accepte vide", () => {
    expect(normaliserSiteWeb("orange-guinee.com")).toBe("https://orange-guinee.com");
    expect(normaliserSiteWeb("  ")).toBeNull();
    expect(normaliserSiteWeb("http://exemple.org/page/")).toBe("http://exemple.org/page");
  });

  it("refuse ce qui n'est pas une adresse web", () => {
    expect(normaliserSiteWeb("javascript:alert(1)")).toBe("invalide");
    expect(normaliserSiteWeb("ftp://exemple.org")).toBe("invalide");
    expect(normaliserSiteWeb("pas une adresse")).toBe("invalide");
    expect(normaliserSiteWeb("https://moi:secret@exemple.org")).toBe("invalide");
  });
});
