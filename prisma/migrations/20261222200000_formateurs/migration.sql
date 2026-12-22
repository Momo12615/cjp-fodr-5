-- CreateTable
CREATE TABLE "formateurs" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "specialite" TEXT NOT NULL,
    "bio" TEXT,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "photoCle" TEXT,
    "photoFichierId" TEXT,
    "photoType" TEXT,
    "photoLargeur" INTEGER,
    "photoHauteur" INTEGER,
    "photoTaille" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "formateurs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "formateurs_visible_ordre_idx" ON "formateurs"("visible", "ordre");
