import { describe, expect, it } from "vitest";

import { confirmationValide } from "../src/lib/confirmation";

describe("confirmation des suppressions forcées", () => {
  it("accepte le nom exact, sans tenir compte des majuscules ni des espaces en trop", () => {
    expect(confirmationValide("  moussa   CAMARA ", "Moussa Camara")).toBe(true);
    expect(confirmationValide("developpement mobiles", "developpement mobiles")).toBe(true);
  });
  it("refuse un nom différent, incomplet ou vide", () => {
    expect(confirmationValide("Moussa", "Moussa Camara")).toBe(false);
    expect(confirmationValide("Développement mobiles", "developpement mobiles")).toBe(false);
    expect(confirmationValide("", "")).toBe(false);
  });
});
