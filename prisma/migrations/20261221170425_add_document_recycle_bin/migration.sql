-- AlterTable
ALTER TABLE "Itinerary" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Quotation" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Itinerary_agencyId_deletedAt_idx" ON "Itinerary"("agencyId", "deletedAt");

-- CreateIndex
CREATE INDEX "Quotation_agencyId_deletedAt_idx" ON "Quotation"("agencyId", "deletedAt");
