-- CreateTable
CREATE TABLE "sats" (
    "id" TEXT NOT NULL,
    "kilde" TEXT NOT NULL,
    "poengtype" TEXT NOT NULL,
    "verdi" DECIMAL(10,4) NOT NULL,
    "gyldigFra" TIMESTAMP(3) NOT NULL,
    "gyldigTil" TIMESTAMP(3),
    "kildeUrl" TEXT,
    "verifisertDato" TIMESTAMP(3),

    CONSTRAINT "sats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "butikk" (
    "id" TEXT NOT NULL,
    "navn" TEXT NOT NULL,
    "amexGodtas" BOOLEAN NOT NULL,

    CONSTRAINT "butikk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sats_kilde_poengtype_key" ON "sats"("kilde", "poengtype");

-- CreateIndex
CREATE UNIQUE INDEX "butikk_navn_key" ON "butikk"("navn");
