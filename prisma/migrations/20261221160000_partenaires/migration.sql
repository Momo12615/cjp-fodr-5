-- CreateEnum
CREATE TYPE "TypePartenaire" AS ENUM ('INSTITUTIONNEL', 'SPONSOR', 'TECHNIQUE', 'MEDIA', 'AUTRE');

-- CreateTable
CREATE TABLE "partenaires" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "siteWeb" TEXT,
    "type" "TypePartenaire",
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "logoCle" TEXT NOT NULL,
    "logoFichierId" TEXT NOT NULL,
    "logoType" TEXT NOT NULL,
    "logoLargeur" INTEGER NOT NULL,
    "logoHauteur" INTEGER NOT NULL,
    "logoTaille" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partenaires_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "partenaires_visible_ordre_idx" ON "partenaires"("visible", "ordre");
