-- Un comité par édition. Les membres actuels vont à l'édition en cours (à défaut, FODR-5).
ALTER TABLE "membres_comite" ADD COLUMN "evenement" TEXT;

UPDATE "membres_comite"
SET "evenement" = COALESCE(
  (SELECT e."code" FROM "reglages" r JOIN "editions" e ON e."id" = r."editionId" WHERE r."id" = 'global'),
  'FODR-5'
);

ALTER TABLE "membres_comite" ALTER COLUMN "evenement" SET NOT NULL;

-- DropIndex
DROP INDEX "membres_comite_visible_pole_ordre_idx";

-- CreateIndex
CREATE INDEX "membres_comite_evenement_visible_ordre_idx" ON "membres_comite"("evenement", "visible", "ordre");
