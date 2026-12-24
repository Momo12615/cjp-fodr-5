-- CreateTable
CREATE TABLE "panelistes" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "fonction" TEXT,
    "bio" TEXT,
    "panel" TEXT NOT NULL,
    "evenement" TEXT NOT NULL,
    "moderateur" BOOLEAN NOT NULL DEFAULT false,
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

    CONSTRAINT "panelistes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "panelistes_evenement_visible_ordre_idx" ON "panelistes"("evenement", "visible", "ordre");
