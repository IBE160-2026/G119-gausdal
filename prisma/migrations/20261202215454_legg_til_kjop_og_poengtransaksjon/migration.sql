-- CreateTable
CREATE TABLE "kjop" (
    "id" TEXT NOT NULL,
    "brukerId" TEXT NOT NULL,
    "belopOre" INTEGER NOT NULL,
    "butikk" TEXT NOT NULL,
    "kortId" TEXT NOT NULL,
    "kjopsdato" TIMESTAMP(3) NOT NULL,
    "trippelTrumf" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kjop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "poengtransaksjon" (
    "id" TEXT NOT NULL,
    "kjopId" TEXT NOT NULL,
    "kilde" TEXT NOT NULL,
    "poeng" INTEGER NOT NULL,
    "satsId" TEXT,
    "trumfKronerOre" INTEGER,

    CONSTRAINT "poengtransaksjon_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "kjop_brukerId_idx" ON "kjop"("brukerId");

-- CreateIndex
CREATE INDEX "poengtransaksjon_kjopId_idx" ON "poengtransaksjon"("kjopId");

-- AddForeignKey
ALTER TABLE "kjop" ADD CONSTRAINT "kjop_brukerId_fkey" FOREIGN KEY ("brukerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kjop" ADD CONSTRAINT "kjop_kortId_fkey" FOREIGN KEY ("kortId") REFERENCES "kort"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "poengtransaksjon" ADD CONSTRAINT "poengtransaksjon_kjopId_fkey" FOREIGN KEY ("kjopId") REFERENCES "kjop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "poengtransaksjon" ADD CONSTRAINT "poengtransaksjon_satsId_fkey" FOREIGN KEY ("satsId") REFERENCES "sats"("id") ON DELETE SET NULL ON UPDATE CASCADE;
