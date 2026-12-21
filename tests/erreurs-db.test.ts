import { describe, expect, it } from "vitest";

import { estErreurConnexion } from "../src/lib/erreurs-db";

describe("estErreurConnexion", () => {
  it("reconnaît les coupures de Neon, y compris dans la cause", () => {
    expect(estErreurConnexion(new Error("Connection terminated due to connection timeout"))).toBe(true);
    expect(estErreurConnexion(new Error("x", { cause: new Error("Connection terminated unexpectedly") }))).toBe(true);
    expect(estErreurConnexion(Object.assign(new Error("read"), { code: "ECONNRESET" }))).toBe(true);
  });

  it("laisse passer les vraies erreurs (contrainte, validation)", () => {
    expect(estErreurConnexion(Object.assign(new Error("Unique constraint failed"), { code: "P2002" }))).toBe(false);
    expect(estErreurConnexion(new Error("Invalid value"))).toBe(false);
  });
});
