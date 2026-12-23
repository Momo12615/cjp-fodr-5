-- CreateTable
CREATE TABLE "cofondateurs" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "parcours" TEXT,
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

    CONSTRAINT "cofondateurs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cofondateurs_visible_ordre_idx" ON "cofondateurs"("visible", "ordre");
