-- CreateTable
CREATE TABLE "membres_comite" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "poste" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "photoCle" TEXT NOT NULL,
    "photoFichierId" TEXT NOT NULL,
    "photoType" TEXT NOT NULL,
    "photoLargeur" INTEGER NOT NULL,
    "photoHauteur" INTEGER NOT NULL,
    "photoTaille" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membres_comite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "membres_comite_visible_ordre_idx" ON "membres_comite"("visible", "ordre");
